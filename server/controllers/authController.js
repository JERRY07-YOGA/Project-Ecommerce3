import { store } from '../models/store.js';

export const signup = async (req, res) => {
  const { email, password, fullName } = req.body;

  if (!email || !password || !fullName) {
    return res.status(400).json({
      message: 'Full name, email, and password are required.'
    });
  }

  const result = await store.signup({ email, password, fullName });

  return res.status(201).json({
    message: 'Account created successfully.',
    ...result
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and password are required.'
    });
  }

  const result = await store.login({ email, password });

  return res.json({
    message: 'Login successful.',
    ...result
  });
};

export const getSession = async (req, res) => {
  if (!req.auth?.user) {
    return res.status(401).json({
      message: 'Session expired or unavailable.'
    });
  }

  return res.json({
    profile: req.auth.user
  });
};

export const updateProfile = async (req, res) => {
  const profile = await store.updateProfile(req.auth.user.id, req.body);
  res.json({ profile });
};

export const logout = async (_req, res) => {
  res.json({
    message: 'Logged out successfully.'
  });
};
