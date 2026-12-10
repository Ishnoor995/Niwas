import properties from '../src/data/properties.js';
import users from '../src/data/users.js';
import reports from '../src/data/reports.js';
import {
  MongooseOwnerVerification,
  MongooseProperty,
  MongooseReport,
  MongooseVerificationHistory,
  MongooseVerifierVisit,
} from './models.js';
import { MongooseUser } from './models/User.js';
import {
  buildSeedOwnerVerifications,
  buildSeedVerifierVisits,
  sanitizeSeedProperty,
} from './store.js';
import { hashPassword } from './services/auth.service.js';
import { encryptText } from './utils/crypto.js';

export async function ensureMongoSeeded({ forceUpsert = false } = {}) {
  try {
    const sanitizedProperties = properties.map((item) =>
      sanitizeSeedProperty({
        ...item,
        _id: item.id,
        status: 'published',
      })
    );

    const propertyCount = await MongooseProperty.countDocuments();
    if (forceUpsert || propertyCount === 0) {
      console.info('[Niwas Backend] Seeding sample properties into MongoDB Atlas...');
      for (const doc of sanitizedProperties) {
        const cleanDoc = {
          ...doc,
          id: undefined,
          createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
          lastVerifiedAt: doc.lastVerifiedAt ? new Date(doc.lastVerifiedAt) : undefined,
          papers_sighted_at: doc.papers_sighted_at ? new Date(doc.papers_sighted_at) : undefined,
        };
        await MongooseProperty.findByIdAndUpdate(doc._id, cleanDoc, {
          upsert: true,
          setDefaultsOnInsert: true,
        });
      }
      console.info(`[Niwas Backend] Seeded ${sanitizedProperties.length} properties into Atlas.`);
    }

    const userCount = await MongooseUser.countDocuments();
    if (forceUpsert || userCount === 0) {
      console.info('[Niwas Backend] Seeding users into MongoDB Atlas...');
      for (const u of users) {
        await MongooseUser.findByIdAndUpdate(
          u.id,
          {
            ...u,
            _id: u.id,
            id: undefined,
            role: u.id === 'user-001' ? 'admin' : 'user',
            verified: u.id === 'user-001' || Boolean(u.verified),
            savedProperties: [
              { propertyId: 'prop-001', note: 'Checked in person by Niwas team', savedAt: new Date() },
            ],
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
      const { hash, salt } = hashPassword('password123');
      await MongooseUser.findByIdAndUpdate(
        'user-admin-demo',
        {
          _id: 'user-admin-demo',
          name: 'Niwas Admin',
          email: 'admin@niwas.in',
          role: 'admin',
          verified: true,
          phone: '+91 98765 00000',
          passwordHash: hash,
          passwordSalt: salt,
          savedProperties: [
            { propertyId: 'prop-001', note: 'Priority verified home', savedAt: new Date() },
          ],
        },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }

    const reportCount = await MongooseReport.countDocuments();
    if (forceUpsert || reportCount === 0) {
      console.info('[Niwas Backend] Seeding reports into MongoDB Atlas...');
      for (const r of reports) {
        await MongooseReport.findByIdAndUpdate(
          r.id,
          {
            ...r,
            _id: r.id,
            id: undefined,
            propertyId: r.propertyId,
            propertyTitle: r.propertyTitle,
            reporterName: r.userName,
            reason: r.reason,
            details: r.detail || '',
            status: r.status,
            createdAt: r.date ? new Date(r.date) : new Date(),
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    }

    const ovCount = await MongooseOwnerVerification.countDocuments();
    if (forceUpsert || ovCount === 0) {
      const seedOvs = buildSeedOwnerVerifications(sanitizedProperties);
      for (const ov of seedOvs) {
        await MongooseOwnerVerification.findByIdAndUpdate(
          ov._id,
          {
            ...ov,
            id: undefined,
            verified_name: encryptText(ov.verified_name),
            verified_at: ov.verified_at ? new Date(ov.verified_at) : new Date(),
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    }

    const visitCount = await MongooseVerifierVisit.countDocuments();
    if (forceUpsert || visitCount === 0) {
      const seedVisits = buildSeedVerifierVisits(sanitizedProperties);
      for (const v of seedVisits) {
        await MongooseVerifierVisit.findByIdAndUpdate(
          v._id,
          {
            ...v,
            id: undefined,
            completed_at: v.completed_at ? new Date(v.completed_at) : null,
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    }

    const historyCount = await MongooseVerificationHistory.countDocuments();
    if (historyCount === 0) {
      let idx = 0;
      for (const item of sanitizedProperties) {
        for (const evt of item.verificationHistory || []) {
          idx += 1;
          await MongooseVerificationHistory.create({
            _id: `hist-${idx}-${item._id}`,
            propertyId: item._id,
            propertyTitle: item.title,
            event: evt.event || 'Verification event',
            detail: evt.detail || '',
            status: evt.status || 'verified',
            verifierName: evt.verifier || 'Field Audit Team',
            createdAt: evt.date ? new Date(evt.date) : new Date(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[Niwas Backend] Auto-seed warning:', err.message);
  }
}
