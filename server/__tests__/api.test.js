import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'niwas-backend-test-'));
process.env.NIWAS_DATA_DIR = tempDir;
process.env.NIWAS_SILENT_LOGS = '1';

const { default: app } = await import('../app.js');
const { store } = await import('../store.js');

let server;
let baseUrl;

async function request(endpoint, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

describe('Niwas Backend API', () => {
  before(async () => {
    store.reset();
    store.init();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test('health endpoint reports embedded storage and seeded counts', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.status, 'ok');
    assert.equal(res.json.storage, 'embedded');
    assert.equal(res.json.counts.properties, 14);
    assert.equal(res.json.counts.users, 9);
    assert.ok(res.json.counts.reports >= 5);
  });

  test('auth register, duplicate check, login, and profile update lifecycle', async () => {
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Aarav Sharma', email: 'aarav@example.com', password: 'secret123' },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.token);
    assert.equal(reg.json.user.role, 'user');

    const dup = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Aarav Dup', email: 'aarav@example.com', password: 'secret123' },
    });
    assert.equal(dup.status, 409);

    const badLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'wrongpassword' },
    });
    assert.equal(badLogin.status, 401);

    const me = await request('/api/users/me', { token: reg.json.token });
    assert.equal(me.status, 200);
    assert.equal(me.json.user.email, 'aarav@example.com');

    const patched = await request('/api/users/me', {
      method: 'PATCH',
      token: reg.json.token,
      body: { name: 'Aarav S.', phone: '+91 98111 22334' },
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.json.user.name, 'Aarav S.');
    assert.equal(patched.json.user.phone, '+91 98111 22334');

    const passUpdate = await request('/api/users/me/password', {
      method: 'PUT',
      token: reg.json.token,
      body: { currentPassword: 'secret123', newPassword: 'newpassword456' },
    });
    assert.equal(passUpdate.status, 200);

    const relogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'newpassword456' },
    });
    assert.equal(relogin.status, 200);
  });

  test('public property discovery, summary metadata, and filters', async () => {
    const list = await request('/api/properties?city=Chandigarh&verifiedOnly=true');
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.json.items));
    assert.ok(list.json.items.length >= 1);
    assert.ok(list.json.totalPages >= 1);
    assert.equal(list.json.items[0].owner.email, undefined);

    const summary = await request('/api/properties/meta/summary');
    assert.equal(summary.status, 200);
    assert.ok(summary.json.totalPublished >= 14);
    assert.ok(Array.isArray(summary.json.cities));
    assert.ok(summary.json.cities.length >= 3);
  });

  test('property creation, authorization guards, verification queue, and availability refresh', async () => {
    const owner = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Simran Kaur', email: 'simran@example.com', password: 'password123' },
    });
    const otherUser = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Other Buyer', email: 'buyer@example.com', password: 'password123' },
    });
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@niwas.in', password: 'password123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.user.role, 'admin');

    const invalidCoords = await request('/api/properties', {
      method: 'POST',
      token: owner.json.token,
      body: {
        title: 'Bad Coord Villa',
        price: 9500000,
        city: 'Mohali',
        locality: 'Sector 70',
        propertyType: 'House',
        listingType: 'buy',
        latitude: 120,
      },
    });
    assert.equal(invalidCoords.status, 400);

    const created = await request('/api/properties', {
      method: 'POST',
      token: owner.json.token,
      body: {
        title: '3 BHK Park Facing Flat in Sector 70',
        price: 8900000,
        city: 'Mohali',
        locality: 'Sector 70',
        propertyType: 'Apartment',
        listingType: 'buy',
        bedrooms: 3,
        bathrooms: 3,
        area: 1650,
        latitude: 30.7046,
        longitude: 76.7179,
      },
    });
    assert.equal(created.status, 201);
    const propId = created.json.property.id;
    assert.equal(created.json.property.status, 'pending');

    // Public viewer cannot see unpublished pending listing, owner can
    const publicPending = await request(`/api/properties/${propId}`);
    assert.equal(publicPending.status, 404);
    const ownerPending = await request(`/api/properties/${propId}`, { token: owner.json.token });
    assert.equal(ownerPending.status, 200);

    // Non-owner cannot edit or confirm availability
    const forbiddenEdit = await request(`/api/properties/${propId}`, {
      method: 'PATCH',
      token: otherUser.json.token,
      body: { price: 1 },
    });
    assert.equal(forbiddenEdit.status, 403);

    // Owner updates price cleanly
    const ownerEdit = await request(`/api/properties/${propId}`, {
      method: 'PATCH',
      token: owner.json.token,
      body: { price: 8600000 },
    });
    assert.equal(ownerEdit.status, 200);
    assert.equal(ownerEdit.json.property.price, 8600000);

    // Owner confirms availability -> updates trust score & status
    const avail = await request(`/api/properties/${propId}/confirm-availability`, {
      method: 'POST',
      token: owner.json.token,
    });
    assert.equal(avail.status, 200);
    assert.equal(avail.json.property.availabilityStatus, 'available');
    assert.ok(avail.json.property.trustScore.total >= 20);

    // Admin verifies & publishes listing
    const verifyCheck = await request(`/api/admin/properties/${propId}/verification`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { check: 'propertyExists', status: 'verified', notes: 'Verified on site.' },
    });
    assert.equal(verifyCheck.status, 200);

    const publishRes = await request(`/api/admin/properties/${propId}/status`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { status: 'published' },
    });
    assert.equal(publishRes.status, 200);
    assert.equal(publishRes.json.property.status, 'published');

    // Now visible publicly
    const publicLive = await request(`/api/properties/${propId}`);
    assert.equal(publicLive.status, 200);

    // Owner sees listing under /api/users/me/listings
    const myListings = await request('/api/users/me/listings', { token: owner.json.token });
    assert.equal(myListings.status, 200);
    assert.ok(myListings.json.items.some((item) => item.id === propId));

    // Delete by owner removes property cleanly
    const del = await request(`/api/properties/${propId}`, {
      method: 'DELETE',
      token: owner.json.token,
    });
    assert.equal(del.status, 200);
    assert.equal(del.json.deleted, true);
  });

  test('inquiries, visit slot booking & conflict detection, saved homes, and admin moderation', async () => {
    const buyer = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Kabir Mehta', email: 'kabir@example.com', password: 'password123' },
    });
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@niwas.in', password: 'password123' },
    });

    // Save property & note
    const saveRes = await request('/api/users/me/saved/prop-001', {
      method: 'PUT',
      token: buyer.json.token,
    });
    assert.equal(saveRes.status, 200);
    const noteRes = await request('/api/users/me/saved/prop-001/note', {
      method: 'PUT',
      token: buyer.json.token,
      body: { note: 'Check sunlight in morning' },
    });
    assert.equal(noteRes.status, 200);
    assert.equal(noteRes.json.note, 'Check sunlight in morning');

    // Submit inquiry & inspect under buyer + admin routes
    const inqRes = await request('/api/properties/prop-001/contact', {
      method: 'POST',
      token: buyer.json.token,
      body: {
        name: 'Kabir Mehta',
        phone: '+91 98765 11223',
        message: 'Is the parking covered and transferable?',
      },
    });
    assert.equal(inqRes.status, 201);

    const myInq = await request('/api/users/me/inquiries', { token: buyer.json.token });
    assert.equal(myInq.status, 200);
    assert.equal(myInq.json.items.length, 1);

    // Book visit & check double-booking protection
    const visitRes = await request('/api/properties/prop-001/visits', {
      method: 'POST',
      token: buyer.json.token,
      body: {
        name: 'Kabir Mehta',
        phone: '+91 98765 11223',
        preferredDate: '2026-12-10',
        timeSlot: '10:00 AM',
      },
    });
    assert.equal(visitRes.status, 201);

    const slotsRes = await request('/api/properties/prop-001/visits/slots?date=2026-12-10');
    assert.equal(slotsRes.status, 200);
    assert.ok(slotsRes.json.bookedSlots.includes('10:00 AM'));
    assert.ok(!slotsRes.json.availableSlots.includes('10:00 AM'));

    const conflictVisit = await request('/api/properties/prop-001/visits', {
      method: 'POST',
      body: {
        name: 'Second Visitor',
        phone: '+91 99999 00001',
        preferredDate: '2026-12-10',
        timeSlot: '10:00 AM',
      },
    });
    assert.equal(conflictVisit.status, 409);

    // Report reality mismatch + duplicate open report guard
    const reportRes = await request('/api/properties/prop-001/reports', {
      method: 'POST',
      token: buyer.json.token,
      body: { reason: 'Incorrect price', details: 'Asking price increased slightly during call.' },
    });
    assert.equal(reportRes.status, 201);

    const dupReport = await request('/api/properties/prop-001/reports', {
      method: 'POST',
      token: buyer.json.token,
      body: { reason: 'Incorrect price', details: 'Duplicate try' },
    });
    assert.equal(dupReport.status, 409);

    // Admin updates inquiry & visit status and checks dashboard counts
    const patchInq = await request(`/api/admin/inquiries/${inqRes.json.inquiry.id}`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { status: 'contacted' },
    });
    assert.equal(patchInq.status, 200);
    assert.equal(patchInq.json.inquiry.status, 'contacted');

    const patchVisit = await request(`/api/admin/visits/${visitRes.json.visit.id}`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { status: 'completed' },
    });
    assert.equal(patchVisit.status, 200);

    const dash = await request('/api/admin/dashboard', { token: adminLogin.json.token });
    assert.equal(dash.status, 200);
    assert.equal(dash.json.totalInquiries, 1);
    assert.equal(dash.json.totalVisits, 1);
  });

  test('zero-document upload rule, OTP/KYC encryption, anti-fraud, and verifier Level 3 visit workflow', async () => {
    const broker = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Rohan Broker', email: 'rohan.broker@example.com', password: 'password123' },
    });
    assert.equal(broker.status, 201);

    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@niwas.in', password: 'password123' },
    });

    // Old /api/uploads/documents endpoint must be completely removed
    const deadDocRoute = await request('/api/uploads/documents/test.pdf', { token: broker.json.token });
    assert.equal(deadDocRoute.status, 404);

    // Property submissions carrying document uploads must be rejected
    const docUploadRejected = await request('/api/properties', {
      method: 'POST',
      token: broker.json.token,
      body: {
        title: '3 BHK Blocked Doc Property',
        price: 7500000,
        city: 'Chandigarh',
        locality: 'Sector 22',
        propertyType: 'Apartment',
        listingType: 'buy',
        documents: [{ name: 'Sale Deed', url: '/api/uploads/documents/fake.pdf' }],
      },
    });
    assert.equal(docUploadRejected.status, 400);

    // Step 4: Phone OTP + DigiLocker eKYC + live selfie liveness + Actual Owner Authorization
    const otpSend = await request('/api/verification/otp/send', {
      method: 'POST',
      token: broker.json.token,
      body: { phone: '+91 98765 98765', purpose: 'lister_phone' },
    });
    assert.equal(otpSend.status, 201);
    assert.ok(otpSend.json.devOtpPreview);

    const otpVerify = await request('/api/verification/otp/verify', {
      method: 'POST',
      token: broker.json.token,
      body: { challengeId: otpSend.json.challengeId, code: otpSend.json.devOtpPreview },
    });
    assert.equal(otpVerify.status, 200);
    assert.equal(otpVerify.json.verified, true);

    const kyc = await request('/api/verification/kyc', {
      method: 'POST',
      token: broker.json.token,
      body: {
        role: 'Broker',
        fullName: 'Rohan Broker',
        provider: 'DigiLocker',
        phoneVerified: true,
        livenessPassed: true,
        selfiePreview: 'data:image/jpeg;base64,testframeplaceholder1234567890abcdef',
        dpdpConsentAccepted: true,
      },
    });
    assert.equal(kyc.status, 201);
    assert.equal(kyc.json.verification.kyc_verified, true);
    assert.equal(kyc.json.verification.verified_name, 'Rohan Broker');

    // Confirm verified_name is encrypted at rest inside store.ownerVerifications
    const storedOv = store.ownerVerifications.find((o) => o._id === kyc.json.verification.id);
    assert.ok(storedOv.verified_name.startsWith('enc:v1:'));

    // Secondary actual owner authorization for Broker role
    const ownerAuth = await request('/api/verification/owner-authorize', {
      method: 'POST',
      token: broker.json.token,
      body: {
        verificationId: kyc.json.verification.id,
        method: 'e_sign',
        ownerName: 'Sukhdev Singh',
        ownerPhone: '+91 99112 33445',
        signatureName: 'Sukhdev Singh',
      },
    });
    assert.equal(ownerAuth.status, 200);
    assert.equal(ownerAuth.json.authorized, true);

    // Draft persistence round-trip
    const draftSave = await request('/api/verification/drafts', {
      method: 'PUT',
      token: broker.json.token,
      body: { currentStep: 5, challengeCode: 'N7K4', data: { title: 'Draft Title' } },
    });
    assert.equal(draftSave.status, 200);
    const draftGet = await request('/api/verification/drafts', { token: broker.json.token });
    assert.equal(draftGet.json.draft.current_step, 5);

    // Create full 6-step listing with 5 live photos & scheduled verifier visit (plus intentional low-price anti-fraud trigger)
    const samplePhotos = ['Exterior / Entrance', 'Living Area', 'Kitchen', 'Bedroom', 'Bathroom'].map(
      (label, i) => ({
        url: `/uploads/images/sample-${i}.jpg`,
        hash: `a1b2c3d4e5f60718293a4b5c6d7e8f90${i}`,
        captured_live: true,
        gps: { lat: 30.7333, lng: 76.7794 },
        timestamp: new Date().toISOString(),
        label,
      })
    );

    const created = await request('/api/properties', {
      method: 'POST',
      token: broker.json.token,
      body: {
        listingType: 'buy',
        propertyType: 'Apartment',
        bedrooms: 3,
        area: 1800,
        price: 1500000, // Low price vs Chandigarh average triggers PRICE_BELOW_AREA_AVERAGE
        title: '3 BHK Courtyard Apartment in Sector 22',
        description: 'Spacious verified property',
        city: 'Chandigarh',
        locality: 'Sector 22',
        societyName: 'Sector 22 Homes',
        pincode: '160022',
        latitude: 30.7333,
        longitude: 76.7794,
        photos: samplePhotos,
        entranceChallengeCode: 'N7K4',
        ownerRole: 'Broker',
        ownerPhone: '+91 98765 98765',
        ownerVerificationId: kyc.json.verification.id,
        ownerDeclarationAccepted: true,
        visitSchedule: {
          preferredDate: '2026-12-15',
          timeSlot: '10:00 AM',
        },
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.property.verification_level, 2);
    assert.ok(created.json.fraudFlags.some((f) => f.code === 'PRICE_BELOW_AREA_AVERAGE'));
    assert.ok(created.json.visit);

    // Photo hash duplicate detection
    const dupHash = await request('/api/verification/photos/check-hash', {
      method: 'POST',
      token: broker.json.token,
      body: { hashes: [samplePhotos[0].hash] },
    });
    assert.equal(dupHash.status, 200);
    assert.equal(dupHash.json.duplicateCount, 1);

    // Verifier Console: fetch visit & confirm >100m photo rejection + valid completion
    const visitId = created.json.visit.id || created.json.visit._id;
    const verifierList = await request('/api/verifier/visits', { token: adminLogin.json.token });
    assert.equal(verifierList.status, 200);
    const assigned = verifierList.json.items.find((v) => v.id === visitId);
    assert.ok(assigned);
    assert.equal(assigned.owner_verification.verified_name, 'Rohan Broker');

    const checklist = {
      owner_identity_matches_selfie: true,
      papers_sighted: true,
      name_on_papers_matches_owner: true,
      property_matches_listing: true,
      geo_photo_within_100m: true,
    };

    const farPhotoRejected = await request(`/api/verifier/visits/${visitId}/complete`, {
      method: 'POST',
      token: adminLogin.json.token,
      body: {
        checklist,
        geo_photos: [{ url: '/uploads/images/field-1.jpg', lat: 30.9, lng: 76.9 }],
      },
    });
    assert.equal(farPhotoRejected.status, 400);

    const visitDone = await request(`/api/verifier/visits/${visitId}/complete`, {
      method: 'POST',
      token: adminLogin.json.token,
      body: {
        checklist,
        geo_photos: [{ url: '/uploads/images/field-1.jpg', lat: 30.7335, lng: 76.7795 }],
        notes: 'Originals sighted cleanly on-site.',
      },
    });
    assert.equal(visitDone.status, 200);
    assert.equal(visitDone.json.property.verification_level, 3);
    assert.equal(visitDone.json.property.papers_sighted, true);
    assert.match(visitDone.json.property.papers_sighted_label, /^Documents sighted and matched to owner on /);
  });

  test('OTP security guards, un-authorized broker Level 0 clamp, and lead/user sync lifecycle', async () => {
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@niwas.in', password: 'password123' },
    });
    const lister = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Anita Broker', email: 'anita.broker@niwas.test', password: 'password123' },
    });
    const otherUser = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Other Account', email: 'other.user@niwas.test', password: 'password123' },
    });
    assert.equal(lister.status, 201);
    assert.equal(otherUser.status, 201);

    const otpSent = await request('/api/verification/otp/send', {
      method: 'POST',
      token: lister.json.token,
      body: { phone: '+91 98111 22333', purpose: 'lister_phone' },
    });
    assert.equal(otpSent.status, 201);

    // Cross-user OTP verify blocked
    const crossVerify = await request('/api/verification/otp/verify', {
      method: 'POST',
      token: otherUser.json.token,
      body: { challengeId: otpSent.json.challengeId, code: otpSent.json.devOtpPreview },
    });
    assert.equal(crossVerify.status, 403);

    // Brute-force attempt lockout after 5 wrong guesses
    for (let i = 0; i < 5; i += 1) {
      const bad = await request('/api/verification/otp/verify', {
        method: 'POST',
        token: lister.json.token,
        body: { challengeId: otpSent.json.challengeId, code: '000000' },
      });
      assert.equal(bad.status, 400);
    }
    const locked = await request('/api/verification/otp/verify', {
      method: 'POST',
      token: lister.json.token,
      body: { challengeId: otpSent.json.challengeId, code: otpSent.json.devOtpPreview },
    });
    assert.equal(locked.status, 429);

    // Valid OTP + KYC WITHOUT owner authorization for Broker role => clamps to Level 0
    const validOtp = await request('/api/verification/otp/send', {
      method: 'POST',
      token: lister.json.token,
      body: { phone: '+91 98111 22333', purpose: 'lister_phone' },
    });
    const okOtp = await request('/api/verification/otp/verify', {
      method: 'POST',
      token: lister.json.token,
      body: { challengeId: validOtp.json.challengeId, code: validOtp.json.devOtpPreview },
    });
    assert.equal(okOtp.status, 200);

    const unauthBrokerKyc = await request('/api/verification/kyc', {
      method: 'POST',
      token: lister.json.token,
      body: {
        role: 'Broker',
        fullName: 'Anita Broker',
        phoneVerified: true,
        livenessPassed: true,
        dpdpConsentAccepted: true,
      },
    });
    assert.equal(unauthBrokerKyc.status, 201);

    const unauthBrokerProp = await request('/api/properties', {
      method: 'POST',
      token: lister.json.token,
      body: {
        listingType: 'buy',
        propertyType: 'Apartment',
        bedrooms: 2,
        area: 1100,
        price: 5500000,
        title: 'Broker Without Owner Auth Listing',
        city: 'Mohali',
        locality: 'Sector 70',
        pincode: '160071',
        latitude: 30.7046,
        longitude: 76.7179,
        photos: [],
        ownerRole: 'Broker',
        ownerPhone: '+91 98111 22333',
        ownerVerificationId: unauthBrokerKyc.json.verification.id,
        ownerDeclarationAccepted: true,
      },
    });
    assert.equal(unauthBrokerProp.status, 201);
    assert.equal(unauthBrokerProp.json.property.verification_level, 0);
    assert.equal(unauthBrokerProp.json.property.verification.ownerVerified.status, 'pending');

    // Inquiry + Visit booking + Admin PATCH returns updated document
    const inq = await request('/api/properties/prop-001/contact', {
      method: 'POST',
      token: otherUser.json.token,
      body: { name: 'Other Account', phone: '+91 99887 76655', message: 'Requesting inspection report details' },
    });
    assert.equal(inq.status, 201);
    const patchInq = await request(`/api/admin/inquiries/${inq.json.inquiry.id}`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { status: 'contacted' },
    });
    assert.equal(patchInq.status, 200);
    assert.equal(patchInq.json.inquiry.status, 'contacted');

    const visit = await request('/api/properties/prop-001/visits', {
      method: 'POST',
      token: otherUser.json.token,
      body: { name: 'Other Account', phone: '+91 99887 76655', preferredDate: '2026-12-20', timeSlot: '03:00 PM' },
    });
    assert.equal(visit.status, 201);
    const patchVisit = await request(`/api/admin/visits/${visit.json.visit.id}`, {
      method: 'PATCH',
      token: adminLogin.json.token,
      body: { status: 'completed' },
    });
    assert.equal(patchVisit.status, 200);
    assert.equal(patchVisit.json.visit.status, 'completed');

    const myInq = await request('/api/users/me/inquiries', { token: otherUser.json.token });
    const myVis = await request('/api/users/me/visits', { token: otherUser.json.token });
    const myListings = await request('/api/users/me/listings', { token: lister.json.token });
    assert.equal(myInq.status, 200);
    assert.equal(myInq.json.items.length, 1);
    assert.equal(myVis.status, 200);
    assert.equal(myVis.json.items.length, 1);
    assert.equal(myListings.status, 200);
    assert.ok(myListings.json.items.some((p) => p.id === unauthBrokerProp.json.property.id));
  });

  test('unknown /api routes return structured JSON 404', async () => {
    const res = await request('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.json.error, 'API endpoint not found.');
  });
});
