import { store } from '../models/store.js';

export const getWishlist = async (req, res) => {
  const products = await store.getWishlist(req.auth.user.id);
  res.json({ products });
};

export const syncWishlist = async (req, res) => {
  const products = await store.syncWishlist(req.auth.user.id, req.body.productIds || []);
  res.json({ products });
};
