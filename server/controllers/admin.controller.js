import {
  deletePropertyAdmin,
  getDashboardMetrics,
  listAdminInquiries,
  listAdminProperties,
  listAdminReports,
  listAdminUsers,
  listAdminVisits,
  listVerificationHistory,
  requestPropertyClarification,
  updateInquiryStatus,
  updatePropertyStatus,
  updatePropertyVerification,
  updateReportStatus,
  updateUserAccount,
  updateVisitStatus,
} from '../services/admin.service.js';

export async function getDashboard(_req, res) {
  const metrics = await getDashboardMetrics();
  res.json(metrics);
}

export async function getAdminProperties(req, res) {
  const result = await listAdminProperties(req.query);
  res.json(result);
}

export async function patchPropertyVerification(req, res) {
  const result = await updatePropertyVerification(req.params.id, req.body || {}, req.user);
  res.json(result);
}

export async function patchPropertyStatus(req, res) {
  const result = await updatePropertyStatus(req.params.id, req.body?.status, req.user);
  res.json(result);
}

export async function postPropertyClarification(req, res) {
  const result = await requestPropertyClarification(req.params.id, req.body?.note, req.user);
  res.json(result);
}

export async function deleteAdminProperty(req, res) {
  const result = await deletePropertyAdmin(req.params.id, req.user);
  res.json(result);
}

export async function getAdminReports(_req, res) {
  const result = await listAdminReports();
  res.json(result);
}

export async function patchReportStatus(req, res) {
  const result = await updateReportStatus(req.params.id, req.body?.status, req.user);
  res.json(result);
}

export async function getAdminUsers(_req, res) {
  const result = await listAdminUsers();
  res.json(result);
}

export async function patchAdminUser(req, res) {
  const result = await updateUserAccount(req.params.id, req.body || {}, req.user);
  res.json(result);
}

export async function getAdminInquiries(_req, res) {
  const result = await listAdminInquiries();
  res.json(result);
}

export async function patchAdminInquiry(req, res) {
  const result = await updateInquiryStatus(req.params.id, req.body?.status);
  res.json(result);
}

export async function getAdminVisits(_req, res) {
  const result = await listAdminVisits();
  res.json(result);
}

export async function patchAdminVisit(req, res) {
  const result = await updateVisitStatus(req.params.id, req.body?.status);
  res.json(result);
}

export async function getAdminHistory(_req, res) {
  const result = await listVerificationHistory();
  res.json(result);
}
