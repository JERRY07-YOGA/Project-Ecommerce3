import { store } from '../models/store.js';

export const getOrders = async (req, res) => {
  const orders = await store.getOrders(req.auth.user.id);
  res.json({ orders });
};

export const createOrder = async (req, res) => {
  const order = await store.createOrder(req.auth.user?.id || null, req.body);
  res.status(201).json({ order });
};

export const getAllOrders = async (_req, res) => {
  const orders = await store.getAllOrders();
  res.json({ orders });
};

export const updateOrderStatus = async (req, res) => {
  const order = await store.updateOrderStatus(req.params.id, req.body.status);
  res.json({ order });
};
