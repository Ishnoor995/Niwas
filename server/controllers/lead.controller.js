import {
  createInquiry,
  createReport,
  getVisitSlotAvailability,
  scheduleVisit,
} from '../services/lead.service.js';

export async function submitInquiry(req, res) {
  const inquiry = await createInquiry(req.params.id, req.body, req.user);
  res.status(201).json({ inquiry });
}

export async function getAvailableVisitSlots(req, res) {
  const availability = await getVisitSlotAvailability(req.params.id, req.query.date);
  res.json(availability);
}

export async function bookPhysicalVisit(req, res) {
  const visit = await scheduleVisit(req.params.id, req.body, req.user);
  res.status(201).json({ visit });
}

export async function submitReport(req, res) {
  const report = await createReport(req.params.id, req.body, req.user);
  res.status(201).json({ report });
}
