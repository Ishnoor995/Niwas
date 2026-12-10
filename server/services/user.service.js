import { Inquiry, Property, Visit } from '../models.js';
import { hashPassword, toPublicUser, verifyPassword } from './auth.service.js';
import { apiError, toPublicProperty, withPropertyId } from '../utils/http.js';

export async function getUserProfileSummary(user) {
  const uid = user._id?.toString();
  const ownerClauses = [{ ownerUserId: uid }];
  if (user.email) {
    ownerClauses.push({ 'owner.email': user.email.toLowerCase() });
  }

  const listingCount = await Property.countDocuments({ $or: ownerClauses });
  return {
    user: toPublicUser(user),
    stats: {
      savedCount: (user.savedProperties || []).length,
      listingCount,
    },
  };
}

export async function updateUserProfile(user, payload = {}) {
  const { name, phone } = payload;
  if (name === undefined && phone === undefined) {
    throw apiError('Provide name or phone to update your profile.');
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      throw apiError('Name must be at least 2 characters.');
    }
    user.name = name.trim().slice(0, 100);
  }

  if (phone !== undefined) {
    if (typeof phone !== 'string' || (phone.trim() && phone.replace(/\D/g, '').length < 7)) {
      throw apiError('Please enter a valid phone number.');
    }
    user.phone = phone.trim().slice(0, 30);
  }

  await user.save();
  return { user: toPublicUser(user) };
}

export async function changeUserPassword(user, { currentPassword, newPassword } = {}) {
  const cleanNew = String(newPassword || '');
  if (cleanNew.length < 6) {
    throw apiError('New password must be at least 6 characters.');
  }

  if (user.passwordHash && user.passwordSalt) {
    const valid = verifyPassword(String(currentPassword || ''), user.passwordHash, user.passwordSalt);
    if (!valid) {
      throw apiError('Current password is incorrect.', 401);
    }
  }

  const { hash, salt } = hashPassword(cleanNew);
  user.passwordHash = hash;
  user.passwordSalt = salt;
  await user.save();
  return { updated: true };
}

export async function getUserSavedProperties(user) {
  const savedList = user.savedProperties || [];
  const ids = savedList.map((saved) => saved.propertyId);
  if (ids.length === 0) return { items: [] };

  const properties = await Property.find({ _id: { $in: ids }, status: 'published' }).lean();
  const savedById = new Map(savedList.map((saved) => [saved.propertyId, saved]));

  return {
    items: properties.map((property) => ({
      ...toPublicProperty(property),
      savedAt: savedById.get(property._id)?.savedAt,
      note: savedById.get(property._id)?.note || '',
    })),
  };
}

export async function saveUserProperty(user, propertyId) {
  const property = await Property.findOne({ _id: propertyId, status: 'published' })
    .select('_id')
    .lean();
  if (!property) throw apiError('Property not found.', 404);

  user.savedProperties = user.savedProperties || [];
  const existing = user.savedProperties.find((item) => item.propertyId === property._id);
  if (!existing) {
    user.savedProperties.push({ propertyId: property._id, savedAt: new Date() });
    await user.save();
  }
  return { saved: true };
}

export async function unsaveUserProperty(user, propertyId) {
  user.savedProperties = (user.savedProperties || []).filter(
    (saved) => saved.propertyId !== propertyId
  );
  await user.save();
}

export async function updateSavedPropertyNote(user, propertyId, note) {
  if (typeof note !== 'string' || note.length > 2000) {
    throw apiError('Notes must be text no longer than 2,000 characters.');
  }
  const saved = (user.savedProperties || []).find((item) => item.propertyId === propertyId);
  if (!saved) throw apiError('Save this property before adding a note.', 404);
  saved.note = note;
  await user.save();
  return { note: saved.note };
}

export async function getUserListings(user) {
  const uid = user._id?.toString();
  const clauses = [{ ownerUserId: uid }];
  if (user.email) {
    clauses.push({ 'owner.email': user.email.toLowerCase() });
  }
  const items = await Property.find({ $or: clauses }).sort({ createdAt: -1 }).lean();
  return { items: items.map(withPropertyId) };
}

export async function getUserInquiries(user) {
  const uid = user._id?.toString();
  const items = await Inquiry.find({
    $or: [{ requesterUserId: uid }, { ownerUserId: uid }],
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return { items: items.map((item) => ({ ...item, id: item._id || item.id })) };
}

export async function getUserVisits(user) {
  const uid = user._id?.toString();
  const items = await Visit.find({
    $or: [{ requesterUserId: uid }, { ownerUserId: uid }],
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return { items: items.map((item) => ({ ...item, id: item._id || item.id })) };
}
