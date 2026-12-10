import {
  Inquiry,
  Property,
  Report,
  VerificationHistory,
  VerifierVisit,
  Visit,
} from '../models.js';
import User from '../models/User.js';
import { calculateTrustScore } from '../../src/utils/trustScore.js';
import { apiError, escapeRegex, withPropertyId } from '../utils/http.js';
import {
  VALID_INQUIRY_STATUSES,
  VALID_LISTING_TYPES,
  VALID_PROPERTY_STATUSES,
  VALID_REPORT_STATUSES,
  VALID_VERIFICATION_KEYS,
  VALID_VERIFICATION_STATUSES,
  VALID_VISIT_STATUSES,
} from '../validators/property.validator.js';

async function appendAuditEvent({
  property,
  propertyId,
  propertyTitle,
  event,
  detail,
  status,
  user,
  pushOnProperty = true,
}) {
  const now = new Date();
  if (pushOnProperty && property) {
    property.verificationHistory = property.verificationHistory || [];
    property.verificationHistory.push({
      date: now,
      event,
      detail,
      status,
      verifier: user.name,
    });
  }

  await VerificationHistory.create({
    propertyId: propertyId || property?.id || property?._id,
    propertyTitle: propertyTitle || property?.title,
    event,
    detail,
    status,
    verifierId: user._id,
    verifierName: user.name,
  });
}

export async function getDashboardMetrics() {
  const [
    totalListings,
    publishedListings,
    verifiedListings,
    pendingListings,
    rejectedListings,
    reportedListings,
    expiredVerification,
    suspiciousListings,
    avgScore,
    totalUsers,
    pendingVisits,
    flaggedAudits,
    openReports,
    openInquiries,
    scheduledVisits,
    totalInquiries,
    totalVisits,
    allProps,
  ] = await Promise.all([
    Property.countDocuments(),
    Property.countDocuments({ status: 'published' }),
    Property.countDocuments({ 'trustScore.total': { $gte: 70 }, status: 'published' }),
    Property.countDocuments({ status: 'pending' }),
    Property.countDocuments({ status: 'rejected' }),
    Report.distinct('propertyId', { status: { $nin: ['dismissed'] } }).then((items) => items.length),
    Property.countDocuments({ lastVerifiedAt: { $lt: new Date(Date.now() - 180 * 86400000) } }),
    Property.countDocuments({ 'trustScore.total': { $lt: 30 }, status: 'published' }),
    Property.aggregate([{ $group: { _id: null, value: { $avg: '$trustScore.total' } } }]),
    User.countDocuments(),
    VerifierVisit.countDocuments({ status: { $in: ['scheduled', 'in_progress'] } }),
    VerifierVisit.countDocuments({ audit_flag: true }),
    Report.countDocuments({ status: { $nin: ['dismissed', 'confirmed'] } }),
    Inquiry.countDocuments({ status: { $nin: ['completed', 'cancelled'] } }),
    Visit.countDocuments({ status: { $nin: ['completed', 'cancelled'] } }),
    Inquiry.countDocuments(),
    Visit.countDocuments(),
    Property.find().select('city status trustScore.total fraud_flags verification_level').lean(),
  ]);

  let fraudFlaggedListings = 0;
  const cityMap = new Map();
  for (const prop of allProps) {
    if ((prop.fraud_flags || []).length > 0) fraudFlaggedListings += 1;
    const city = prop.city || 'Other';
    const current = cityMap.get(city) || { city, count: 0, totalTrust: 0 };
    current.count += 1;
    current.totalTrust += prop.trustScore?.total || 0;
    cityMap.set(city, current);
  }
  const cityBreakdown = Array.from(cityMap.values())
    .map((c) => ({ ...c, avgTrust: Math.round(c.totalTrust / c.count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalListings,
    publishedListings,
    verifiedListings,
    pendingListings,
    rejectedListings,
    reportedListings,
    expiredVerification,
    suspiciousListings,
    fraudFlaggedListings,
    averageTrustScore: Math.round(avgScore[0]?.value || 0),
    totalUsers,
    pendingVerifierVisits: pendingVisits,
    flaggedAudits,
    openReports,
    openInquiries,
    scheduledVisits,
    totalInquiries,
    totalVisits,
    cityBreakdown,
  };
}

export async function listAdminProperties(query = {}) {
  const filter = {};
  if (query.status && VALID_PROPERTY_STATUSES.has(query.status)) {
    filter.status = query.status;
  }
  if (query.city && typeof query.city === 'string' && query.city !== 'all') {
    filter.city = new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i');
  }
  if (query.listingType && VALID_LISTING_TYPES.has(query.listingType)) {
    filter.listingType = query.listingType;
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ title: search }, { city: search }, { locality: search }, { 'owner.name': search }];
  }

  const items = await Property.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  return { items: items.map(withPropertyId) };
}

export async function updatePropertyVerification(id, { check, status, notes }, adminUser) {
  if (!VALID_VERIFICATION_KEYS.has(check) || !VALID_VERIFICATION_STATUSES.has(status)) {
    throw apiError('Choose a supported verification check and status.');
  }
  const property = await Property.findById(id);
  if (!property) throw apiError('Property not found.', 404);

  const now = new Date();
  property.verification[check].status = status;
  property.verification[check].date = now;
  property.verification[check].verifier = adminUser.name;
  if (typeof notes === 'string') {
    property.verification[check].notes = notes.slice(0, 1000);
  }
  property.trustScore = calculateTrustScore(property.verification, property.createdAt);
  property.lastVerifiedAt = now;

  const detail = typeof notes === 'string' && notes.trim()
    ? notes.trim().slice(0, 1000)
    : `Status set to ${status}.`;

  await appendAuditEvent({
    property,
    event: `${check} ${status}`,
    detail,
    status,
    user: adminUser,
    pushOnProperty: true,
  });

  await property.save();
  return { property: withPropertyId(property.toObject()) };
}

export async function updatePropertyStatus(id, status, adminUser) {
  if (!VALID_PROPERTY_STATUSES.has(status)) {
    throw apiError('Choose a valid listing status.');
  }
  const existing = await Property.findById(id);
  if (!existing) throw apiError('Property not found.', 404);

  existing.status = status;
  if (status === 'published' && (!existing.verification_level || existing.verification_level < 1)) {
    existing.verification_level = 1;
  }
  await existing.save();

  await appendAuditEvent({
    property: existing,
    event: `Listing ${status}`,
    detail: `Administrator changed listing status to ${status}.`,
    status,
    user: adminUser,
    pushOnProperty: false,
  });

  return { property: withPropertyId(existing.toObject()) };
}

export async function requestPropertyClarification(id, rawNote, adminUser) {
  const note =
    typeof rawNote === 'string' && rawNote.trim()
      ? rawNote.trim().slice(0, 1000)
      : 'Administrator requested additional verification clarification from lister.';
  const property = await Property.findById(id);
  if (!property) throw apiError('Property not found.', 404);

  await appendAuditEvent({
    property,
    event: 'Clarification requested',
    detail: note,
    status: 'pending',
    user: adminUser,
    pushOnProperty: true,
  });
  await property.save();

  return { property: withPropertyId(property.toObject()) };
}

export async function deletePropertyAdmin(id, adminUser) {
  const property = await Property.findById(id).lean();
  if (!property) throw apiError('Property not found.', 404);

  await Property.deleteOne({ _id: property._id || id });
  await appendAuditEvent({
    propertyId: property._id || id,
    propertyTitle: property.title,
    event: 'Listing removed',
    detail: 'Administrator deleted listing from inventory registry.',
    status: 'rejected',
    user: adminUser,
    pushOnProperty: false,
  });

  return { deleted: true, id };
}

export async function listAdminReports() {
  const items = await Report.find().sort({ createdAt: -1 }).limit(500).lean();
  return { items: items.map((item) => ({ ...item, id: item.id || item._id })) };
}

export async function updateReportStatus(id, status, adminUser) {
  if (!VALID_REPORT_STATUSES.has(status)) {
    throw apiError('Choose a valid report status.');
  }

  const report = await Report.findByIdAndUpdate(
    id,
    { status, reviewedBy: adminUser._id, reviewedAt: new Date() },
    { returnDocument: 'after', runValidators: true }
  );
  if (!report) throw apiError('Report not found.', 404);

  if (status === 'confirmed') {
    await Property.updateOne({ _id: report.propertyId }, { $set: { availabilityStatus: 'reported' } });
  }

  const data = report.toObject();
  return { report: { ...data, id: data.id || data._id } };
}

export async function listAdminUsers() {
  const [users, allProps] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(500).lean(),
    Property.find().select('ownerUserId owner.email trustScore.total').lean(),
  ]);

  const propsByUser = new Map();
  for (const prop of allProps) {
    const keys = [prop.ownerUserId, prop.owner?.email?.toLowerCase()].filter(Boolean);
    for (const k of keys) {
      const list = propsByUser.get(k) || [];
      list.push(prop);
      propsByUser.set(k, list);
    }
  }

  return {
    items: users.map((user) => {
      const uid = user._id?.toString();
      const emailKey = user.email?.toLowerCase();
      const owned = propsByUser.get(uid) || propsByUser.get(emailKey) || [];
      const uniqueOwned = Array.from(new Set(owned));
      const avgTrust = uniqueOwned.length
        ? Math.round(
            uniqueOwned.reduce((sum, p) => sum + (p.trustScore?.total || 0), 0) / uniqueOwned.length
          )
        : (user.trustScore ?? (user.verified || user.googleId ? 85 : 50));

      return {
        id: uid,
        name: user.name,
        email: user.email,
        picture: user.picture,
        phone: user.phone,
        role: user.role || 'user',
        verified: Boolean(user.verified ?? user.googleId ?? user.role === 'admin'),
        joinedDate: user.createdAt || user.joinedDate,
        listingCount: uniqueOwned.length,
        trustScore: avgTrust,
      };
    }),
  };
}

export async function updateUserAccount(targetId, { role, verified }, adminUser) {
  const user = await User.findById(targetId);
  if (!user) throw apiError('User not found.', 404);

  if (role !== undefined) {
    if (!['user', 'admin'].includes(role)) {
      throw apiError('Invalid role value.');
    }
    if (targetId === adminUser._id?.toString() && role !== 'admin') {
      throw apiError('You cannot demote your own active administrator session.');
    }
    user.role = role;
  }

  if (typeof verified === 'boolean') {
    user.verified = verified;
  }

  await user.save();

  await appendAuditEvent({
    propertyId: targetId,
    propertyTitle: `Account: ${user.name || user.email}`,
    event:
      role !== undefined
        ? `Role updated to ${user.role}`
        : `Account ${user.verified ? 'verified' : 'unverified'}`,
    detail: `${user.email} updated by ${adminUser.name}.`,
    status: 'verified',
    user: adminUser,
    pushOnProperty: false,
  });

  return {
    user: {
      id: user._id?.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      verified: Boolean(user.verified ?? user.googleId),
    },
  };
}

export async function listAdminInquiries() {
  const items = await Inquiry.find().sort({ createdAt: -1 }).limit(500).lean();
  return {
    items: items.map((inq) => ({
      ...inq,
      id: inq.id || inq._id,
      status: inq.status || 'new',
    })),
  };
}

export async function updateInquiryStatus(id, status) {
  if (!VALID_INQUIRY_STATUSES.has(status)) {
    throw apiError('Choose a valid inquiry status.');
  }
  const inquiry = await Inquiry.findByIdAndUpdate(
    id,
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!inquiry) throw apiError('Inquiry not found.', 404);
  const data = inquiry.toObject();
  return { inquiry: { ...data, id: data.id || data._id } };
}

export async function listAdminVisits() {
  const items = await Visit.find().sort({ createdAt: -1 }).limit(500).lean();
  return {
    items: items.map((v) => ({
      ...v,
      id: v.id || v._id,
      status: v.status || 'confirmed',
    })),
  };
}

export async function updateVisitStatus(id, status) {
  if (!VALID_VISIT_STATUSES.has(status)) {
    throw apiError('Choose a valid visit status.');
  }
  const visit = await Visit.findByIdAndUpdate(
    id,
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!visit) throw apiError('Scheduled visit not found.', 404);
  const data = visit.toObject();
  return { visit: { ...data, id: data.id || data._id } };
}

export async function listVerificationHistory() {
  const items = await VerificationHistory.find().sort({ createdAt: -1 }).limit(500).lean();
  return { items: items.map((item) => ({ ...item, id: item.id || item._id, date: item.createdAt })) };
}
