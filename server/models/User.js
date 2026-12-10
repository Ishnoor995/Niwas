import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { store } from '../store.js';
import { createCollectionProxy, makeDocumentWrapper } from './proxyFactory.js';

const { Schema } = mongoose;

const savedPropertySchema = new Schema({
  propertyId: { type: String, ref: 'Property', required: true },
  note: { type: String, maxlength: 2000, default: '' },
  savedAt: { type: Date, default: Date.now },
}, { _id: false });

const userSchema = new Schema({
  _id: { type: String, default: () => `user-${crypto.randomUUID()}` },
  firebaseUid: { type: String, unique: true, sparse: true, index: true },
  googleId: { type: String, unique: true, sparse: true, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  passwordHash: String,
  passwordSalt: String,
  picture: String,
  phone: String,
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  trustScore: Number,
  savedProperties: { type: [savedPropertySchema], default: [] },
}, { timestamps: true, versionKey: false });

export const MongooseUser = mongoose.models.User || mongoose.model('User', userSchema);

const wrapUser = (data) =>
  makeDocumentWrapper(
    {
      savedProperties: [],
      ...data,
    },
    () => store.users,
    (u, doc) => u._id === doc._id || u.id === doc._id || u.email === doc.email,
  );

const User = createCollectionProxy({
  mongooseModel: MongooseUser,
  getCollection: () => store.users,
  idPrefix: 'user',
  wrapDoc: wrapUser,
  matchIdentity: (u, doc) => u._id === doc._id || u.id === doc._id || u.email === doc.email,
  defaultFields: (data) => ({
    savedProperties: data.savedProperties || [],
    role: data.role || 'user',
  }),
});

export default User;
