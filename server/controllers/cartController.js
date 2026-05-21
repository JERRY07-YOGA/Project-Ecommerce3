import { store } from '../models/store.js';

export const getCart = async (req, res) => {
  const items = await store.getCart(req.auth.user.id);
  res.json({ items });
};

export const syncCart = async (req, res) => {
  const items = await store.syncCart(req.auth.user.id, req.body.items || []);
  res.json({ items });
};
