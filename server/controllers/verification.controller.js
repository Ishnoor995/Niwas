import {
  authorizeActualOwner,
  checkPhotoHashes,
  clearUserDraft,
  getUserDraft,
  sendPhoneOtp,
  upsertUserDraft,
  verifyOwnerIdentityKyc,
  verifyPhoneOtp,
} from '../services/verification.service.js';

export async function sendOtp(req, res) {
  const result = await sendPhoneOtp({
    phone: req.body?.phone,
    purpose: req.body?.purpose,
    user: req.user,
  });
  res.status(201).json(result);
}

export async function verifyOtp(req, res) {
  const result = await verifyPhoneOtp({
    challengeId: req.body?.challengeId,
    code: req.body?.code,
    user: req.user,
  });
  res.json(result);
}

export async function submitKycVerification(req, res) {
  const result = await verifyOwnerIdentityKyc({
    user: req.user,
    ...(req.body || {}),
  });
  res.status(201).json(result);
}

export async function authorizeOwner(req, res) {
  const result = await authorizeActualOwner({
    user: req.user,
    ...(req.body || {}),
  });
  res.json(result);
}

export async function verifyPhotoHashes(req, res) {
  const result = await checkPhotoHashes(req.body || {});
  res.json(result);
}

export async function getDraft(req, res) {
  const result = await getUserDraft(req.user);
  res.json(result);
}

export async function saveDraft(req, res) {
  const result = await upsertUserDraft(req.user, req.body || {});
  res.json(result);
}

export async function deleteDraft(req, res) {
  const result = await clearUserDraft(req.user);
  res.json(result);
}
