import { Inquiry, Property, Report, Visit } from '../models.js';
import { apiError } from '../utils/http.js';
import {
  VISIT_TIME_SLOTS,
  validateInquiryPayload,
  validateReportPayload,
  validateVisitPayload,
} from '../validators/property.validator.js';

async function getPublishedPropertyOrThrow(propertyId) {
  const property = await Property.findOne({ _id: propertyId, status: 'published' }).lean();
  if (!property) throw apiError('Property not found.', 404);
  return property;
}

export async function createInquiry(propertyId, payload, viewerUser = null) {
  const property = await getPublishedPropertyOrThrow(propertyId);
  const clean = validateInquiryPayload(payload);

  const inquiry = await Inquiry.create({
    propertyId: property._id,
    propertyTitle: property.title,
    ownerName: property.owner?.name || 'Property Lister',
    ownerUserId: property.ownerUserId || undefined,
    requesterUserId: viewerUser?._id?.toString() || undefined,
    name: clean.name,
    phone: clean.phone,
    email: clean.email,
    message: clean.message,
    status: 'new',
  });

  const data = inquiry.toObject ? inquiry.toObject() : inquiry;
  return { ...data, id: data.id || data._id };
}

export async function getVisitSlotAvailability(propertyId, date) {
  await getPublishedPropertyOrThrow(propertyId);
  const cleanDate = typeof date === 'string' && !Number.isNaN(Date.parse(date))
    ? date.slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const activeVisits = await Visit.find({
    propertyId,
    preferredDate: cleanDate,
    status: { $ne: 'cancelled' },
  }).lean();

  const bookedSlots = Array.from(new Set(activeVisits.map((v) => v.timeSlot).filter(Boolean)));
  const allSlots = Array.from(VISIT_TIME_SLOTS);
  const availableSlots = allSlots.filter((slot) => !bookedSlots.includes(slot));

  return {
    propertyId,
    date: cleanDate,
    allSlots,
    bookedSlots,
    availableSlots,
  };
}

export async function scheduleVisit(propertyId, payload, viewerUser = null) {
  const property = await getPublishedPropertyOrThrow(propertyId);
  const clean = validateVisitPayload(payload);

  const existingSlot = await Visit.findOne({
    propertyId: property._id,
    preferredDate: clean.preferredDate,
    timeSlot: clean.timeSlot,
    status: { $ne: 'cancelled' },
  }).lean();

  if (existingSlot) {
    throw apiError(
      `${clean.timeSlot} on ${clean.preferredDate} is already reserved. Please select another slot.`,
      409
    );
  }

  const visit = await Visit.create({
    propertyId: property._id,
    propertyTitle: property.title,
    location: `${property.locality}, ${property.city}`,
    ownerUserId: property.ownerUserId || undefined,
    requesterUserId: viewerUser?._id?.toString() || undefined,
    name: clean.name,
    phone: clean.phone,
    preferredDate: clean.preferredDate,
    timeSlot: clean.timeSlot,
    notes: clean.notes,
    status: 'confirmed',
  });

  const data = visit.toObject ? visit.toObject() : visit;
  return { ...data, id: data.id || data._id };
}

export async function createReport(propertyId, payload, user) {
  const property = await getPublishedPropertyOrThrow(propertyId);
  const clean = validateReportPayload(payload);

  const duplicateOpen = await Report.findOne({
    propertyId: property._id,
    reporterId: user._id?.toString(),
    status: { $in: ['pending', 'investigating'] },
  }).lean();

  if (duplicateOpen) {
    throw apiError('You already have an open reality report under review for this listing.', 409);
  }

  const report = await Report.create({
    propertyId: property._id,
    propertyTitle: property.title,
    reporterId: user._id?.toString(),
    reporterName: user.name,
    reason: clean.reason,
    details: clean.details,
    status: 'pending',
  });

  const data = report.toObject ? report.toObject() : report;
  return { ...data, id: data.id || data._id };
}
