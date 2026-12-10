import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { store } from './store.js';
import { createCollectionProxy, isMongoConnected } from './models/proxyFactory.js';

const { Schema } = mongoose;

const verificationCheckSchema = new Schema({
  status: { type: String, enum: ['verified', 'reviewed', 'pending', 'failed', 'expired', 'not_provided'], default: 'pending' },
  date: { type: Date, default: null },
  verifier: String,
  method: String,
  confirmedBy: String,
  capturedBy: String,
  count: Number,
  notes: String,
}, { _id: false, strict: false });

const paperOutcomeItemSchema = new Schema({
  name: { type: String, required: true },
  status: { type: String, enum: ['reviewed', 'verified', 'pending', 'failed', 'not_provided', 'rejected'], default: 'pending' },
  date: { type: Date, default: null },
}, { _id: false });

const photoMetaSchema = new Schema({
  url: { type: String, required: true },
  hash: String,
  captured_live: { type: Boolean, default: false },
  gps: { type: Schema.Types.Mixed, default: null },
  timestamp: String,
  label: String,
}, { _id: false });

const propertySchema = new Schema({
  _id: { type: String, default: () => `listing-${crypto.randomUUID()}` },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  price: { type: Number, required: true, min: 1 },
  city: { type: String, required: true, trim: true, maxlength: 80, index: true },
  locality: { type: String, required: true, trim: true, maxlength: 120 },
  society_name: { type: String, trim: true, maxlength: 120 },
  pincode: { type: String, trim: true, maxlength: 12 },
  address: { type: String, trim: true, maxlength: 500 },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  location: {
    lat: Number,
    lng: Number,
    address: String,
    city: String,
    locality: String,
    society_name: String,
    pincode: String,
  },
  propertyType: { type: String, required: true, maxlength: 80 },
  listingType: { type: String, enum: ['buy', 'rent', 'commercial'], required: true, index: true },
  bedrooms: { type: Number, min: 0, max: 100 },
  bathrooms: { type: Number, min: 0, max: 100 },
  area: { type: Number, min: 0 },
  floor: Schema.Types.Mixed,
  totalFloors: Number,
  facing: String,
  age: String,
  furnishing: String,
  description: { type: String, maxlength: 5000 },
  amenities: [String],
  images: [String],
  photos: { type: [photoMetaSchema], default: [] },
  entrance_challenge_code: String,
  owner: {
    name: { type: String, required: true },
    verified: { type: Boolean, default: false },
    type: { type: String, default: 'Owner' },
    phone: String,
    email: String,
    joinedDate: String,
    listingCount: { type: Number, default: 1 },
    responseRate: Number,
  },
  ownerUserId: { type: String, index: true },
  verification: {
    propertyExists: { type: verificationCheckSchema, default: () => ({}) },
    locationVerified: { type: verificationCheckSchema, default: () => ({}) },
    availabilityVerified: { type: verificationCheckSchema, default: () => ({}) },
    ownerVerified: { type: verificationCheckSchema, default: () => ({}) },
    photosVerified: { type: verificationCheckSchema, default: () => ({}) },
    documentsReviewed: {
      checked: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      items: { type: [paperOutcomeItemSchema], default: [] },
    },
  },
  verification_level: { type: Number, min: 0, max: 3, default: 0 },
  papers_sighted: { type: Boolean, default: false },
  papers_sighted_at: Date,
  badge_expires_at: Date,
  fraud_flags: { type: [Schema.Types.Mixed], default: [] },
  trustScore: {
    total: { type: Number, default: 0 },
    breakdown: { type: Schema.Types.Mixed, default: {} },
  },
  verificationHistory: [{
    date: Date,
    event: String,
    detail: String,
    status: String,
    verifier: String,
  }],
  reports: [Schema.Types.Mixed],
  lastVerifiedAt: Date,
  availabilityStatus: { type: String, enum: ['available', 'pending', 'reported', 'unknown', 'unavailable'], default: 'pending', index: true },
  status: { type: String, enum: ['draft', 'pending', 'published', 'rejected', 'archived'], default: 'published', index: true },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true, versionKey: false });

const ownerVerificationSchema = new Schema({
  _id: { type: String, default: () => `ov-${crypto.randomUUID()}` },
  user_id: { type: String, required: true, index: true },
  listing_id: { type: String, index: true },
  role: { type: String, enum: ['Owner', 'Family member', 'Broker'], required: true },
  phone_verified: { type: Boolean, default: false },
  kyc_verified: { type: Boolean, default: false },
  verified_name: { type: String, required: true },
  selfie_match_score: { type: Number, min: 0, max: 100 },
  provider_ref: String,
  selfie_preview: String,
  liveness_passed: { type: Boolean, default: false },
  owner_authorization: { type: Schema.Types.Mixed, default: {} },
  dpdp_consent: { type: Schema.Types.Mixed, default: {} },
  verified_at: { type: Date, default: Date.now },
}, { timestamps: true, versionKey: false });

const verifierVisitSchema = new Schema({
  _id: { type: String, default: () => `vvisit-${crypto.randomUUID()}` },
  listing_id: { type: String, required: true, index: true },
  verifier_id: { type: String, index: true },
  verifier_name: String,
  owner_user_id: { type: String, index: true },
  scheduled_at: { preferredDate: String, timeSlot: String },
  completed_at: Date,
  checklist: {
    owner_identity_matches_selfie: { type: Boolean, default: false },
    papers_sighted: { type: Boolean, default: false },
    name_on_papers_matches_owner: { type: Boolean, default: false },
    property_matches_listing: { type: Boolean, default: false },
    geo_photo_within_100m: { type: Boolean, default: false },
  },
  geo_photos: { type: [Schema.Types.Mixed], default: [] },
  notes: { type: String, maxlength: 1500 },
  audit_flag: { type: Boolean, default: false },
  second_verifier_audit: { type: Schema.Types.Mixed },
  visit_fee: { type: Schema.Types.Mixed },
  owner_declaration: { accepted: Boolean, timestamp: String },
  status: { type: String, enum: ['scheduled', 'in_progress', 'completed', 'flagged', 'cancelled'], default: 'scheduled', index: true },
}, { timestamps: true, versionKey: false });

const listingDraftSchema = new Schema({
  _id: { type: String, default: () => `draft-${crypto.randomUUID()}` },
  user_id: { type: String, required: true, unique: true, index: true },
  current_step: { type: Number, default: 1 },
  challenge_code: String,
  data: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, versionKey: false });

const reportSchema = new Schema({
  _id: { type: String, default: () => `rpt-${crypto.randomUUID()}` },
  propertyId: { type: String, required: true, index: true },
  propertyTitle: String,
  reporterId: { type: String, required: true, index: true },
  reporterName: String,
  reason: { type: String, required: true, maxlength: 120 },
  details: { type: String, maxlength: 2000 },
  status: { type: String, enum: ['pending', 'investigating', 'confirmed', 'dismissed'], default: 'pending', index: true },
  reviewedBy: { type: String },
  reviewedAt: Date,
}, { timestamps: true, versionKey: false });

const historySchema = new Schema({
  _id: { type: String, default: () => `vh-${crypto.randomUUID()}` },
  propertyId: { type: String, index: true },
  propertyTitle: String,
  event: { type: String, required: true },
  detail: String,
  status: String,
  verifierId: { type: String },
  verifierName: String,
}, { timestamps: true, versionKey: false });

const inquirySchema = new Schema({
  _id: { type: String, default: () => `inq-${crypto.randomUUID()}` },
  propertyId: { type: String, required: true, index: true },
  propertyTitle: String,
  ownerName: String,
  ownerUserId: { type: String, index: true },
  requesterUserId: { type: String, index: true },
  name: { type: String, required: true, maxlength: 120 },
  phone: { type: String, required: true, maxlength: 30 },
  email: { type: String, maxlength: 160, default: '' },
  message: { type: String, required: true, maxlength: 1000 },
  status: { type: String, enum: ['new', 'contacted', 'completed', 'cancelled'], default: 'new', index: true },
}, { timestamps: true, versionKey: false });

const visitSchema = new Schema({
  _id: { type: String, default: () => `visit-${crypto.randomUUID()}` },
  propertyId: { type: String, required: true, index: true },
  propertyTitle: String,
  location: String,
  ownerUserId: { type: String, index: true },
  requesterUserId: { type: String, index: true },
  name: { type: String, required: true, maxlength: 120 },
  phone: { type: String, required: true, maxlength: 30 },
  preferredDate: { type: String, required: true, index: true },
  timeSlot: { type: String, required: true },
  notes: { type: String, maxlength: 500, default: '' },
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'confirmed', index: true },
}, { timestamps: true, versionKey: false });

const otpChallengeSchema = new Schema({
  _id: { type: String, default: () => `otp-${crypto.randomUUID()}` },
  user_id: { type: String, required: true, index: true },
  phone: { type: String, required: true },
  purpose: { type: String, default: 'lister_phone' },
  code_hash: { type: String, required: true },
  expires_at: { type: Number, required: true },
  verified: { type: Boolean, default: false },
  attempts: { type: Number, default: 0 },
  consumed: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });

export const MongooseProperty = mongoose.models.Property || mongoose.model('Property', propertySchema);
export const MongooseOwnerVerification =
  mongoose.models.OwnerVerification || mongoose.model('OwnerVerification', ownerVerificationSchema);
export const MongooseVerifierVisit =
  mongoose.models.VerifierVisit || mongoose.model('VerifierVisit', verifierVisitSchema);
export const MongooseListingDraft =
  mongoose.models.ListingDraft || mongoose.model('ListingDraft', listingDraftSchema);
export const MongooseOtpChallenge =
  mongoose.models.OtpChallenge || mongoose.model('OtpChallenge', otpChallengeSchema);
export const MongooseReport = mongoose.models.Report || mongoose.model('Report', reportSchema);
export const MongooseVerificationHistory =
  mongoose.models.VerificationHistory || mongoose.model('VerificationHistory', historySchema);
export const MongooseInquiry = mongoose.models.Inquiry || mongoose.model('Inquiry', inquirySchema);
export const MongooseVisit = mongoose.models.Visit || mongoose.model('Visit', visitSchema);

export { isMongoConnected };

export const Property = createCollectionProxy({
  mongooseModel: MongooseProperty,
  getCollection: () => store.properties,
  idPrefix: 'listing',
  insertPosition: 'push',
  onAggregate: (items) => {
    const total = items.reduce((acc, p) => acc + (p.trustScore?.total || 0), 0);
    const avg = items.length ? Math.round(total / items.length) : 0;
    return [{ _id: null, value: avg }];
  },
});

export const OwnerVerification = createCollectionProxy({
  mongooseModel: MongooseOwnerVerification,
  getCollection: () => store.ownerVerifications,
  idPrefix: 'ov',
  insertPosition: 'unshift',
});

export const VerifierVisit = createCollectionProxy({
  mongooseModel: MongooseVerifierVisit,
  getCollection: () => store.verifierVisits,
  idPrefix: 'vvisit',
  insertPosition: 'unshift',
  defaultFields: () => ({ status: 'scheduled', audit_flag: false }),
});

export const ListingDraft = createCollectionProxy({
  mongooseModel: MongooseListingDraft,
  getCollection: () => store.drafts,
  idPrefix: 'draft',
  insertPosition: 'unshift',
});

export const Report = createCollectionProxy({
  mongooseModel: MongooseReport,
  getCollection: () => store.reports,
  idPrefix: 'rpt',
  insertPosition: 'unshift',
  defaultFields: () => ({ status: 'pending' }),
});

export const VerificationHistory = createCollectionProxy({
  mongooseModel: MongooseVerificationHistory,
  getCollection: () => store.history,
  idPrefix: 'vh',
  insertPosition: 'unshift',
});

export const Inquiry = createCollectionProxy({
  mongooseModel: MongooseInquiry,
  getCollection: () => store.inquiries,
  idPrefix: 'inq',
  insertPosition: 'unshift',
  defaultFields: () => ({ status: 'new' }),
});

export const Visit = createCollectionProxy({
  mongooseModel: MongooseVisit,
  getCollection: () => store.visits,
  idPrefix: 'visit',
  insertPosition: 'unshift',
  defaultFields: () => ({ status: 'confirmed' }),
});

export const OtpChallenge = createCollectionProxy({
  mongooseModel: MongooseOtpChallenge,
  getCollection: () => store.otpChallengesList,
  idPrefix: 'otp',
  insertPosition: 'unshift',
  defaultFields: () => ({ verified: false, attempts: 0, consumed: false }),
});
