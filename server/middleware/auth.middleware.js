import { firebaseAdminAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { syncFirebaseUser, getOrCreateDemoUser, verifyToken } from '../services/auth.service.js';
import User from '../models/User.js';

async function resolveAuthenticatedUser(token) {
  if (token === 'demo-admin-token' || token.startsWith('demo-admin')) {
    return getOrCreateDemoUser('admin');
  }
  if (token === 'demo-user-token' || token.startsWith('demo-user')) {
    return getOrCreateDemoUser('user');
  }

  const decoded = verifyToken(token);
  if (decoded && (decoded.userId || decoded.email)) {
    let user = decoded.email ? await User.findOne({ email: decoded.email }) : null;
    if (!user && decoded.userId) {
      user = await User.findOne({ _id: decoded.userId });
    }
    if (user) return user;
  }

  if (isFirebaseAdminConfigured) {
    const claims = await firebaseAdminAuth.verifyIdToken(token, true);
    return { user: await syncFirebaseUser(claims), firebaseClaims: claims };
  }

  return null;
}

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Sign in to continue.' });

  const token = match[1].trim();
  try {
    const resolved = await resolveAuthenticatedUser(token);
    if (!resolved) {
      return res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    }
    if (resolved.firebaseClaims) {
      req.firebaseClaims = resolved.firebaseClaims;
      req.user = resolved.user;
    } else {
      req.user = resolved;
    }
    return next();
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    if (error.code === 11000) {
      return res.status(409).json({ error: 'This email is already linked to another account.' });
    }
    if (typeof error.code === 'string' && error.code.startsWith('auth/')) {
      return res.status(401).json({ error: 'Your session is invalid or expired. Sign in again.' });
    }
    return next(error);
  }
}

export async function optionalAuth(req, _res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return next();

  try {
    const resolved = await resolveAuthenticatedUser(match[1].trim());
    if (resolved?.firebaseClaims) {
      req.firebaseClaims = resolved.firebaseClaims;
      req.user = resolved.user;
    } else if (resolved) {
      req.user = resolved;
    }
  } catch {
    // Public endpoints gracefully ignore expired or malformed tokens
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    return next();
  };
}

export const requireAdmin = requireRole('admin');
