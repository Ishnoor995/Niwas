import {
  changeUserPassword,
  getUserInquiries,
  getUserListings,
  getUserProfileSummary,
  getUserSavedProperties,
  getUserVisits,
  saveUserProperty,
  unsaveUserProperty,
  updateSavedPropertyNote,
  updateUserProfile,
} from '../services/user.service.js';

export async function getMyProfile(req, res) {
  const profile = await getUserProfileSummary(req.user);
  res.json(profile);
}

export async function patchMyProfile(req, res) {
  const updated = await updateUserProfile(req.user, req.body);
  res.json(updated);
}

export async function updateMyPassword(req, res) {
  const result = await changeUserPassword(req.user, req.body);
  res.json(result);
}

export async function getMySavedProperties(req, res) {
  const result = await getUserSavedProperties(req.user);
  res.json(result);
}

export async function putMySavedProperty(req, res) {
  const result = await saveUserProperty(req.user, req.params.id);
  res.json(result);
}

export async function deleteMySavedProperty(req, res) {
  await unsaveUserProperty(req.user, req.params.id);
  res.status(204).end();
}

export async function putMySavedNote(req, res) {
  const result = await updateSavedPropertyNote(req.user, req.params.id, req.body?.note);
  res.json(result);
}

export async function getMyListings(req, res) {
  const result = await getUserListings(req.user);
  res.json(result);
}

export async function getMyInquiries(req, res) {
  const result = await getUserInquiries(req.user);
  res.json(result);
}

export async function getMyVisits(req, res) {
  const result = await getUserVisits(req.user);
  res.json(result);
}
