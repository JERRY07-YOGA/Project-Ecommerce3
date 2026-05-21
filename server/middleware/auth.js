import { asyncHandler } from './asyncHandler.js';
import { store } from '../models/store.js';

const getAccessToken = (req) => {
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    return null;
  }

  return authorization.slice(7).trim();
};

export const attachUser = asyncHandler(async (req, _res, next) => {
  const accessToken = getAccessToken(req);
  req.auth = {
    accessToken,
    user: null
  };

  if (accessToken) {
    const session = await store.getSession(accessToken);
    req.auth.user = session?.profile || null;
  }

  next();
});

export const requireAuth = (req, res, next) => {
  if (!req.auth?.user) {
    return res.status(401).json({
      message: 'Authentication required.'
    });
  }

  return next();
};

export const requireAdmin = (req, res, next) => {
  if (!req.auth?.user || req.auth.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Admin access required.'
    });
  }

  return next();
};
