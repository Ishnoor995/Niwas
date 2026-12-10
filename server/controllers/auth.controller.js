import { toPublicUser, getOrCreateDemoUser, loginUser, registerUser } from '../services/auth.service.js';

export function getCurrentUser(req, res) {
  return res.json({ user: toPublicUser(req.user) });
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const result = await loginUser({ email, password });
    return res.json(result);
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    return next(error);
  }
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    const result = await registerUser({ name, email, password });
    return res.status(201).json(result);
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    return next(error);
  }
}

export async function demoLogin(req, res) {
  const role = req.body?.role === 'admin' ? 'admin' : 'user';
  const user = await getOrCreateDemoUser(role);
  const token = role === 'admin' ? 'demo-admin-token' : 'demo-user-token';
  return res.json({
    token,
    user: toPublicUser(user),
  });
}
