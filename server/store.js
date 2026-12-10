import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import propertiesData from '../src/data/properties.js';
import usersData from '../src/data/users.js';
import reportsData from '../src/data/reports.js';
import { calculateTrustScore } from '../src/utils/trustScore.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.resolve(currentDir, '..', '.data');

function getDbFilePath() {
  const targetDir = process.env.NIWAS_DATA_DIR
    ? path.resolve(process.env.NIWAS_DATA_DIR)
    : defaultDataDir;
  return { dir: targetDir, file: path.join(targetDir, 'niwas-db.json') };
}

function ensureDataDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getNestedValue(obj, keyPath) {
  if (!obj) return undefined;
  if (keyPath in obj) return obj[keyPath];
  const parts = keyPath.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

function setNestedValue(obj, keyPath, value) {
  const parts = keyPath.split('.');
  let current = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!current[part] || typeof current[part] !== 'object') {
      current[part] = {};
    }
    current = current[part];
  }
  current[parts[parts.length - 1]] = value;
}

function deleteNestedValue(obj, keyPath) {
  const parts = keyPath.split('.');
  let current = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!current || typeof current !== 'object') return;
    current = current[parts[i]];
  }
  if (current && typeof current === 'object') {
    delete current[parts[parts.length - 1]];
  }
}

function normalizeComparable(itemVal, targetVal) {
  if (targetVal instanceof Date) {
    const target = targetVal.getTime();
    const current = itemVal instanceof Date
      ? itemVal.getTime()
      : (itemVal ? Date.parse(itemVal) : NaN);
    return [current, target];
  }
  const current = itemVal instanceof Date
    ? itemVal.getTime()
    : (typeof targetVal === 'number' ? Number(itemVal) : itemVal);
  return [current, targetVal];
}

function toSortComparable(val) {
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return val;
}

function matchQuery(item, query = {}) {
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or') {
      if (!Array.isArray(val) || !val.some((subQuery) => matchQuery(item, subQuery))) {
        return false;
      }
      continue;
    }
    const itemVal = getNestedValue(item, key);
    if (val instanceof RegExp) {
      if (!val.test(String(itemVal ?? ''))) return false;
    } else if (val && typeof val === 'object' && !(val instanceof Date) && !Array.isArray(val)) {
      if ('$gte' in val) {
        const [current, target] = normalizeComparable(itemVal, val.$gte);
        if (!(current >= target)) return false;
      }
      if ('$lte' in val) {
        const [current, target] = normalizeComparable(itemVal, val.$lte);
        if (!(current <= target)) return false;
      }
      if ('$gt' in val) {
        const [current, target] = normalizeComparable(itemVal, val.$gt);
        if (!(current > target)) return false;
      }
      if ('$lt' in val) {
        const [current, target] = normalizeComparable(itemVal, val.$lt);
        if (!(current < target)) return false;
      }
      if ('$ne' in val && itemVal === val.$ne) {
        return false;
      }
      if ('$in' in val && Array.isArray(val.$in) && !val.$in.includes(itemVal)) {
        return false;
      }
      if ('$nin' in val && Array.isArray(val.$nin) && val.$nin.includes(itemVal)) {
        return false;
      }
      if ('$exists' in val && Boolean(itemVal !== undefined) !== val.$exists) {
        return false;
      }
    } else if (itemVal !== val) {
      return false;
    }
  }
  return true;
}

function sortItems(items, sortObj) {
  if (!sortObj || Object.keys(sortObj).length === 0) return items;
  return [...items].sort((a, b) => {
    for (const [key, dir] of Object.entries(sortObj)) {
      const aVal = toSortComparable(getNestedValue(a, key));
      const bVal = toSortComparable(getNestedValue(b, key));
      if (aVal === bVal) continue;
      if (aVal === undefined || aVal === null || Number.isNaN(aVal)) return 1;
      if (bVal === undefined || bVal === null || Number.isNaN(bVal)) return -1;
      const factor = dir === -1 || dir === 'desc' ? -1 : 1;
      return aVal > bVal ? factor : -factor;
    }
    return 0;
  });
}

function applyFieldProjection(item, selectSpec) {
  if (!selectSpec || typeof selectSpec !== 'string') return item;
  const tokens = selectSpec.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return item;

  const isExclusion = tokens.every((token) => token.startsWith('-'));
  const clone = JSON.parse(JSON.stringify(item));

  if (isExclusion) {
    for (const token of tokens) {
      deleteNestedValue(clone, token.slice(1));
    }
    return clone;
  }

  const result = {};
  if (!tokens.includes('-_id') && clone._id !== undefined) {
    result._id = clone._id;
  }
  for (const token of tokens) {
    if (token.startsWith('-')) continue;
    const val = getNestedValue(clone, token);
    if (val !== undefined) {
      setNestedValue(result, token, val);
    }
  }
  return result;
}

class QueryBuilder {
  constructor(getItemsFn) {
    this._getItems = getItemsFn;
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._selectFields = null;
  }

  sort(s) {
    this._sort = s;
    return this;
  }

  skip(n) {
    this._skip = n;
    return this;
  }

  limit(n) {
    this._limit = n;
    return this;
  }

  select(fields) {
    this._selectFields = fields;
    return this;
  }

  lean() {
    return this;
  }

  async exec() {
    let items = await this._getItems();
    if (this._sort) items = sortItems(items, this._sort);
    if (this._skip) items = items.slice(this._skip);
    if (this._limit !== null && this._limit !== undefined) items = items.slice(0, this._limit);
    const serialized = JSON.parse(JSON.stringify(items));
    if (this._selectFields) {
      return serialized.map((entry) => applyFieldProjection(entry, this._selectFields));
    }
    return serialized;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

function buildSeedHistory(properties) {
  const entries = [];
  for (const property of properties) {
    const events = Array.isArray(property.verificationHistory) ? property.verificationHistory : [];
    for (const evt of events) {
      entries.push({
        _id: `hist-${entries.length + 1}-${property._id || property.id}`,
        propertyId: property._id || property.id,
        propertyTitle: property.title,
        event: evt.event || 'Verification event',
        detail: evt.detail || '',
        status: evt.status || 'verified',
        verifierName: evt.verifier || 'Field Audit Team',
        createdAt: evt.date ? new Date(evt.date).toISOString() : new Date().toISOString(),
      });
    }
  }
  entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return entries.slice(0, 60);
}

function sanitizeSeedProperty(raw) {
  const docs = raw.verification?.documentsReviewed;
  const cleanedDocs = docs
    ? {
        checked: docs.checked || 0,
        total: docs.total || 0,
        items: (docs.items || []).map((item) => ({
          name: item.name,
          status: item.status,
          date: item.date,
        })),
      }
    : { checked: 0, total: 0, items: [] };

  const verificationLevel =
    (raw.trustScore?.total || 0) >= 80 && cleanedDocs.checked > 0
      ? 3
      : raw.verification?.locationVerified?.status === 'verified'
        ? 2
        : raw.verification?.ownerVerified?.status === 'verified'
          ? 1
          : 0;

  return {
    ...raw,
    _id: raw._id || raw.id,
    status: raw.status || 'published',
    verification_level: raw.verification_level ?? verificationLevel,
    papers_sighted: raw.papers_sighted ?? (verificationLevel === 3),
    papers_sighted_at: raw.papers_sighted_at ?? (verificationLevel === 3 ? raw.lastVerifiedAt : undefined),
    createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
    lastVerifiedAt: raw.lastVerifiedAt ? new Date(raw.lastVerifiedAt).toISOString() : undefined,
    verification: {
      ...(raw.verification || {}),
      documentsReviewed: cleanedDocs,
    },
    trustScore: calculateTrustScore(
      { ...(raw.verification || {}), documentsReviewed: cleanedDocs },
      raw.createdAt
    ),
  };
}

function buildSeedVerifierVisits(properties) {
  const scheduled = [];
  const candidates = properties.slice(0, 3);
  candidates.forEach((prop, idx) => {
    const isCompleted = idx > 0;
    scheduled.push({
      _id: `vvisit-seed-${idx + 1}`,
      id: `vvisit-seed-${idx + 1}`,
      listing_id: prop._id || prop.id,
      verifier_id: isCompleted ? 'user-admin-demo' : null,
      verifier_name: isCompleted ? 'Niwas Admin' : null,
      owner_user_id: prop.ownerUserId || `user-00${idx + 1}`,
      scheduled_at: {
        preferredDate: new Date(Date.now() + (idx + 1) * 86400000).toISOString().slice(0, 10),
        timeSlot: idx === 0 ? '10:00 AM' : '03:00 PM',
      },
      completed_at: isCompleted ? prop.lastVerifiedAt || new Date().toISOString() : null,
      checklist: {
        owner_identity_matches_selfie: isCompleted,
        papers_sighted: isCompleted,
        name_on_papers_matches_owner: isCompleted,
        property_matches_listing: isCompleted,
        geo_photo_within_100m: isCompleted,
      },
      geo_photos: isCompleted && prop.images?.[0]
        ? [
            {
              url: prop.images[0],
              lat: prop.latitude || 30.7333,
              lng: prop.longitude || 76.7794,
              distance_meters: 24,
              timestamp: prop.lastVerifiedAt || new Date().toISOString(),
            },
          ]
        : [],
      notes: isCompleted
        ? 'Original papers sighted on-site and matched against owner identity. No copies retained.'
        : 'Assigned for on-site verification and physical paper sighting.',
      audit_flag: idx === 1,
      status: isCompleted ? 'completed' : 'scheduled',
      visit_fee: { tier: 'Level 3', amount_inr: 999, status: 'waived_launch' },
      owner_declaration: { accepted: true, timestamp: prop.createdAt },
      createdAt: prop.createdAt || new Date().toISOString(),
    });
  });
  return scheduled;
}

function buildSeedOwnerVerifications(properties) {
  return properties.slice(0, 4).map((prop, idx) => ({
    _id: `ov-seed-${idx + 1}`,
    id: `ov-seed-${idx + 1}`,
    user_id: prop.ownerUserId || `user-00${idx + 1}`,
    listing_id: prop._id || prop.id,
    role: prop.owner?.type === 'Broker' ? 'Broker' : 'Owner',
    phone_verified: true,
    kyc_verified: true,
    verified_name: prop.owner?.name || 'Verified Owner',
    selfie_match_score: 94 - idx * 2,
    provider_ref: `digilocker-ref-${1000 + idx}`,
    verified_at: prop.lastVerifiedAt || prop.createdAt || new Date().toISOString(),
    liveness_passed: true,
    owner_authorization: {
      required: prop.owner?.type === 'Broker',
      method: prop.owner?.type === 'Broker' ? 'owner_otp' : null,
      confirmed: true,
      confirmed_at: prop.createdAt || new Date().toISOString(),
    },
    dpdp_consent: {
      accepted: true,
      policy_version: '2026-DPDP-v1',
      timestamp: prop.createdAt || new Date().toISOString(),
    },
    createdAt: prop.createdAt || new Date().toISOString(),
  }));
}

class LocalStore {
  constructor() {
    this.properties = [];
    this.users = [];
    this.reports = [];
    this.history = [];
    this.inquiries = [];
    this.visits = [];
    this.ownerVerifications = [];
    this.verifierVisits = [];
    this.drafts = [];
    this.otpChallenges = new Map();
    this.otpChallengesList = [];
    this.initialized = false;
    this._loadedPath = null;
  }

  reset() {
    this.properties = [];
    this.users = [];
    this.reports = [];
    this.history = [];
    this.inquiries = [];
    this.visits = [];
    this.ownerVerifications = [];
    this.verifierVisits = [];
    this.drafts = [];
    this.otpChallenges = new Map();
    this.otpChallengesList = [];
    this.initialized = false;
    this._loadedPath = null;
  }

  init() {
    const { dir, file } = getDbFilePath();
    if (this.initialized && this._loadedPath === file) return;
    ensureDataDir(dir);

    if (fs.existsSync(file)) {
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const parsed = JSON.parse(raw);
        this.properties = (parsed.properties || []).map(sanitizeSeedProperty);
        this.users = parsed.users || [];
        this.reports = parsed.reports || [];
        this.history = parsed.history || [];
        this.inquiries = parsed.inquiries || [];
        this.visits = parsed.visits || [];
        this.ownerVerifications = parsed.ownerVerifications || buildSeedOwnerVerifications(this.properties);
        this.verifierVisits = parsed.verifierVisits || buildSeedVerifierVisits(this.properties);
        this.drafts = parsed.drafts || [];
        this.otpChallengesList = parsed.otpChallengesList || [];
        if (!Array.isArray(this.history) || this.history.length === 0) {
          this.history = buildSeedHistory(this.properties);
        }
        this.initialized = true;
        this._loadedPath = file;
        if (!process.env.NIWAS_SILENT_LOGS) {
          console.info(
            `[Niwas Store] Loaded ${this.properties.length} properties, ${this.users.length} users, and ${this.reports.length} reports from local storage.`
          );
        }
        return;
      } catch (err) {
        console.warn('[Niwas Store] Error reading local DB file, re-seeding:', err.message);
      }
    }

    this.properties = propertiesData.map((p) => sanitizeSeedProperty(p));

    this.users = usersData.map((u) => ({
      ...u,
      _id: u.id,
      role: u.id === 'user-001' ? 'admin' : 'user',
      verified: u.id === 'user-001' || Boolean(u.verified),
      savedProperties: [
        { propertyId: 'prop-001', note: 'Checked with agent', savedAt: new Date().toISOString() },
        { propertyId: 'prop-003', note: 'High trust score, good location', savedAt: new Date().toISOString() },
      ],
      createdAt: u.joinedDate ? new Date(u.joinedDate).toISOString() : new Date().toISOString(),
    }));

    if (!this.users.some((u) => u.email === 'admin@niwas.in')) {
      this.users.unshift({
        _id: 'user-admin-demo',
        id: 'user-admin-demo',
        name: 'Niwas Admin',
        email: 'admin@niwas.in',
        role: 'admin',
        phone: '+91 98765 00000',
        verified: true,
        savedProperties: [{ propertyId: 'prop-001', note: 'Priority verification done', savedAt: new Date().toISOString() }],
        createdAt: new Date().toISOString(),
      });
    }

    this.reports = reportsData.map((r) => ({
      ...r,
      _id: r.id,
      details: r.detail || '',
      reporterId: r.userId,
      reporterName: r.userName,
      createdAt: r.date || new Date().toISOString(),
    }));

    this.inquiries = [];
    this.visits = [];
    this.ownerVerifications = buildSeedOwnerVerifications(this.properties);
    this.verifierVisits = buildSeedVerifierVisits(this.properties);
    this.drafts = [];
    this.history = buildSeedHistory(this.properties);
    this.initialized = true;
    this._loadedPath = file;
    this.persist();
    if (!process.env.NIWAS_SILENT_LOGS) {
      console.info(`[Niwas Store] Initialized with ${this.properties.length} properties and seed data.`);
    }
  }

  persist() {
    try {
      const { dir, file } = getDbFilePath();
      ensureDataDir(dir);
      const payload = {
        properties: this.properties,
        users: this.users,
        reports: this.reports,
        history: this.history,
        inquiries: this.inquiries,
        visits: this.visits,
        ownerVerifications: this.ownerVerifications,
        verifierVisits: this.verifierVisits,
        drafts: this.drafts,
        otpChallengesList: this.otpChallengesList,
      };
      const serialized = JSON.stringify(payload, null, 2);
      const tempFile = `${file}.tmp`;
      fs.writeFileSync(tempFile, serialized, 'utf8');
      fs.renameSync(tempFile, file);
    } catch (err) {
      console.error('[Niwas Store] Failed to save DB to disk:', err.message);
    }
  }
}

export const store = new LocalStore();
export function initStore() {
  store.init();
}
export {
  matchQuery,
  sortItems,
  applyFieldProjection,
  QueryBuilder,
  getNestedValue,
  setNestedValue,
  sanitizeSeedProperty,
  buildSeedVerifierVisits,
  buildSeedOwnerVerifications,
};
