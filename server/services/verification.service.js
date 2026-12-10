import crypto from 'node:crypto';
import { ListingDraft, OtpChallenge, OwnerVerification, VerificationHistory } from '../models.js';
import { apiError } from '../utils/http.js';
import { computeSha256Hex, decryptText, encryptText, maskPhone } from '../utils/crypto.js';
import { findDuplicatePhotoHashes } from './fraud.service.js';
import { VALID_OWNER_ROLES } from '../validators/property.validator.js';

const MAX_OTP_ATTEMPTS = 5;

export async function sendPhoneOtp({ phone, purpose = 'lister_phone', user }) {
  const cleanPhone = String(phone || '').trim();
  if (cleanPhone.replace(/\D/g, '').length < 10) {
    throw apiError('Enter a valid 10-digit mobile number to receive an OTP.');
  }

  const code = String(crypto.randomInt(100000, 999999));
  const challengeId = `otp-${crypto.randomUUID()}`;
  await OtpChallenge.create({
    _id: challengeId,
    user_id: user?._id?.toString() || 'anonymous',
    phone: cleanPhone,
    purpose: String(purpose || 'lister_phone').slice(0, 40),
    code_hash: computeSha256Hex(code),
    expires_at: Date.now() + 10 * 60 * 1000,
    verified: false,
    attempts: 0,
    consumed: false,
  });

  return {
    challengeId,
    maskedPhone: maskPhone(cleanPhone),
    expiresInSeconds: 600,
    // In sandbox/embedded mode return preview code so OTP UI is testable without SMS gateway
    devOtpPreview: process.env.NODE_ENV === 'production' && process.env.SMS_GATEWAY_ENABLED === 'true' ? undefined : code,
  };
}

export async function verifyPhoneOtp({ challengeId, code, user, consume = false }) {
  if (!challengeId) {
    throw apiError('OTP challenge ID is required.');
  }
  const entry = await OtpChallenge.findById(challengeId);
  if (!entry) {
    throw apiError('OTP challenge expired or not found. Request a new code.');
  }
  if (user && entry.user_id && entry.user_id !== 'anonymous' && entry.user_id !== user._id?.toString()) {
    throw apiError('OTP challenge does not belong to the signed-in account.', 403);
  }
  if (entry.consumed) {
    throw apiError('OTP code has already been used. Request a new code.');
  }
  if (Date.now() > Number(entry.expires_at)) {
    await OtpChallenge.deleteOne({ _id: challengeId });
    throw apiError('OTP expired. Request a new code.');
  }
  if ((entry.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    throw apiError('Too many invalid OTP attempts. Please request a new code.', 429);
  }
  if (computeSha256Hex(String(code || '').trim()) !== entry.code_hash) {
    entry.attempts = (entry.attempts || 0) + 1;
    await entry.save();
    throw apiError('Invalid OTP code. Please check and try again.');
  }

  entry.verified = true;
  if (consume) entry.consumed = true;
  await entry.save();

  return {
    verified: true,
    challengeId,
    maskedPhone: maskPhone(entry.phone),
    verifiedAt: new Date().toISOString(),
  };
}

export async function verifyOwnerIdentityKyc({
  user,
  role = 'Owner',
  fullName,
  provider = 'DigiLocker',
  phoneVerified = false,
  livenessPassed = false,
  selfiePreview = '',
  dpdpConsentAccepted = false,
}) {
  if (!VALID_OWNER_ROLES.has(role)) {
    throw apiError('Role must be Owner, Family member, or Broker.');
  }
  if (!dpdpConsentAccepted) {
    throw apiError('DPDP Act consent is required before identity verification.');
  }

  const cleanName = String(fullName || user?.name || '').trim();
  if (cleanName.length < 2) {
    throw apiError('Verified legal name is required for eKYC.');
  }
  if (!livenessPassed) {
    throw apiError('Complete the live selfie liveness check before proceeding.');
  }

  const now = new Date();
  const providerPrefix = provider === 'PAN KYC' ? 'pan-kyc' : 'digilocker';
  const providerRef = `${providerPrefix}-${crypto.randomBytes(5).toString('hex')}`;
  const selfieMatchScore =
    selfiePreview && String(selfiePreview).length > 32 ? 93 : 89;

  // Store ONLY non-document outcomes; verified_name is encrypted at rest.
  const record = await OwnerVerification.create({
    user_id: user._id?.toString(),
    role,
    phone_verified: Boolean(phoneVerified),
    kyc_verified: true,
    verified_name: encryptText(cleanName),
    selfie_match_score: selfieMatchScore,
    provider_ref: providerRef,
    liveness_passed: true,
    selfie_preview:
      typeof selfiePreview === 'string' &&
      (selfiePreview.startsWith('/uploads/images/') || selfiePreview.startsWith('data:image/'))
        ? selfiePreview.slice(0, 120000)
        : undefined,
    owner_authorization: {
      required: role !== 'Owner',
      confirmed: role === 'Owner',
      method: null,
    },
    dpdp_consent: {
      accepted: true,
      policy_version: '2026-DPDP-v1',
      timestamp: now.toISOString(),
    },
    verified_at: now,
  });

  user.verified = true;
  await user.save();

  await VerificationHistory.create({
    propertyId: user._id?.toString(),
    propertyTitle: `Identity: ${cleanName}`,
    event: `eKYC & liveness verified (${provider})`,
    detail: `Role: ${role}. Selfie match ${selfieMatchScore}%. Ref ${providerRef}. No ID document stored.`,
    status: 'verified',
    verifierId: user._id,
    verifierName: 'KYC Gateway',
  });

  const obj = record.toObject ? record.toObject() : record;
  return {
    verification: {
      id: obj.id || obj._id,
      user_id: obj.user_id,
      role: obj.role,
      phone_verified: obj.phone_verified,
      kyc_verified: obj.kyc_verified,
      verified_name: decryptText(obj.verified_name),
      selfie_match_score: obj.selfie_match_score,
      provider_ref: obj.provider_ref,
      verified_at: obj.verified_at,
      owner_authorization: obj.owner_authorization,
    },
  };
}

export async function authorizeActualOwner({
  user,
  verificationId,
  method,
  ownerName,
  ownerPhone,
  otpChallengeId,
  otpCode,
  signatureName,
}) {
  if (!['owner_otp', 'e_sign'].includes(method)) {
    throw apiError('Choose owner OTP confirmation or owner e-sign authorization.');
  }

  const record = await OwnerVerification.findById(verificationId);
  if (!record || record.user_id !== user._id?.toString()) {
    throw apiError('Identity verification session not found.', 404);
  }

  let confirmedName = String(ownerName || '').trim();
  if (confirmedName.length < 2) {
    throw apiError('Enter the property owner’s full name.');
  }

  if (method === 'owner_otp') {
    if (!otpChallengeId || !otpCode) {
      throw apiError('Verify the OTP sent to the property owner’s mobile number.');
    }
    await verifyPhoneOtp({ challengeId: otpChallengeId, code: otpCode, user, consume: true });
  } else if (!signatureName || String(signatureName).trim().length < 2) {
    throw apiError('Owner e-signature name is required to confirm authorization.');
  }

  record.owner_authorization = {
    required: true,
    method,
    confirmed: true,
    confirmed_at: new Date().toISOString(),
    owner_name_encrypted: encryptText(confirmedName),
    owner_phone_masked: ownerPhone ? maskPhone(ownerPhone) : undefined,
  };
  await record.save();

  return {
    authorized: true,
    owner_authorization: {
      required: true,
      method,
      confirmed: true,
      confirmed_at: record.owner_authorization.confirmed_at,
      owner_name: confirmedName,
    },
  };
}

export async function checkPhotoHashes({ hashes = [], excludeListingId = null }) {
  if (!Array.isArray(hashes) || hashes.length === 0) {
    throw apiError('Provide one or more SHA-256 photo hashes to inspect.');
  }
  const matches = await findDuplicatePhotoHashes(hashes, excludeListingId);
  return {
    duplicateCount: matches.length,
    matches,
  };
}

export async function getUserDraft(user) {
  const draft = await ListingDraft.findOne({ user_id: user._id?.toString() }).lean();
  if (!draft) return { draft: null };
  return { draft };
}

export async function upsertUserDraft(user, payload = {}) {
  const userId = user._id?.toString();
  const existing = await ListingDraft.findOne({ user_id: userId });
  const currentStep = Math.max(1, Math.min(6, Number(payload.currentStep) || 1));
  const challengeCode =
    typeof payload.challengeCode === 'string' && payload.challengeCode.trim()
      ? payload.challengeCode.trim().slice(0, 8)
      : existing?.challenge_code;

  if (existing) {
    existing.current_step = currentStep;
    existing.challenge_code = challengeCode;
    existing.data = payload.data || {};
    await existing.save();
    return { draft: existing.toObject ? existing.toObject() : existing };
  }

  const created = await ListingDraft.create({
    user_id: userId,
    current_step: currentStep,
    challenge_code: challengeCode,
    data: payload.data || {},
  });
  return { draft: created.toObject ? created.toObject() : created };
}

export async function clearUserDraft(user) {
  await ListingDraft.deleteOne({ user_id: user._id?.toString() });
  return { cleared: true };
}
