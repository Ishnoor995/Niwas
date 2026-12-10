import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'niwas-secure-jwt-secret-key-2026';

const adminEmails = new Set(
  (process.env.ADMIN_EMAILS || 'admin@niwas.in,admin@example.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

function authError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  if (!hash || !salt) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
  } catch {
    return false;
  }
}

export function generateToken(user) {
  return jwt.sign(
    {
      userId: user.id || user._id?.toString() || user._id,
      email: user.email,
      role: user.role || 'user',
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export async function registerUser({ name, email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const cleanPassword = String(password || '');

  if (cleanName.length < 2) {
    throw authError('Name must be at least 2 characters.');
  }
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    throw authError('Please enter a valid email address.');
  }
  if (cleanPassword.length < 6) {
    throw authError('Password must be at least 6 characters.');
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw authError('An account with this email already exists. Please sign in.', 409);
  }

  const { hash, salt } = hashPassword(cleanPassword);
  const role = adminEmails.has(cleanEmail) ? 'admin' : 'user';

  const userId = `user-${crypto.randomUUID()}`;
  const user = new User({
    _id: userId,
    id: userId,
    name: cleanName,
    email: cleanEmail,
    passwordHash: hash,
    passwordSalt: salt,
    role,
    savedProperties: [],
    createdAt: new Date(),
  });

  await user.save();
  const token = generateToken(user);
  return { token, user: toPublicUser(user) };
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    throw authError('Please enter both email and password.');
  }

  let user = await User.findOne({ email: cleanEmail });
  if (!user) {
    // If it's the default demo admin email, automatically create/seed it
    if (cleanEmail === 'admin@niwas.in') {
      user = await getOrCreateDemoUser('admin');
    } else {
      throw authError('Invalid email or password.', 401);
    }
  }

  // If user has a password set, verify it
  if (user.passwordHash && user.passwordSalt) {
    const valid = verifyPassword(cleanPassword, user.passwordHash, user.passwordSalt);
    if (!valid) {
      throw authError('Invalid email or password.', 401);
    }
  } else {
    // For users seeded without password or demo users, initialize their password with the one provided
    const { hash, salt } = hashPassword(cleanPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    await user.save();
  }

  const token = generateToken(user);
  return { token, user: toPublicUser(user) };
}

export async function getOrCreateDemoUser(role = 'admin') {
  const email = role === 'admin' ? 'admin@niwas.in' : 'demo@niwas.in';
  let user = await User.findOne({ email });
  if (!user) {
    const { hash, salt } = hashPassword('password123');
    user = new User({
      _id: role === 'admin' ? 'user-admin-demo' : 'user-demo-001',
      id: role === 'admin' ? 'user-admin-demo' : 'user-demo-001',
      name: role === 'admin' ? 'Niwas Admin' : 'Demo Homebuyer',
      email,
      role,
      phone: '+91 98765 00000',
      passwordHash: hash,
      passwordSalt: salt,
      savedProperties: [
        { propertyId: 'prop-001', note: 'Verified by our on-ground team', savedAt: new Date() }
      ],
      createdAt: new Date(),
    });
    await user.save();
  }
  return user;
}

export async function syncFirebaseUser(claims) {
  const firebaseUid = claims.uid;
  const email = claims.email?.trim().toLowerCase();
  if (!firebaseUid || !email) {
    throw authError('Your Firebase account must have an email address.', 401);
  }
  if (!claims.email_verified) {
    throw authError('Verify your email address before signing in.', 403);
  }

  let user = await User.findOne({ firebaseUid });
  if (!user) {
    user = await User.findOne({ email });
    if (user?.firebaseUid && user.firebaseUid !== firebaseUid) {
      throw authError('This email is already linked to a different Firebase account.', 409);
    }
    if (!user) user = new User({ email, savedProperties: [] });
  }

  const nextRole = adminEmails.has(email) ? 'admin' : 'user';
  const nextName = claims.name?.trim() || email.split('@')[0];
  const nextPicture = claims.picture || undefined;
  const hasChanges = user.firebaseUid !== firebaseUid
    || user.email !== email
    || user.name !== nextName
    || user.picture !== nextPicture
    || user.role !== nextRole;

  user.firebaseUid = firebaseUid;
  user.email = email;
  user.name = nextName;
  user.picture = nextPicture;
  user.role = nextRole;
  if (hasChanges || user.isNew) await user.save();

  return user;
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id || user._id?.toString() || user._id,
    name: user.name,
    email: user.email,
    picture: user.picture,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}
