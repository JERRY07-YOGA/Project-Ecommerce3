import { store } from '../models/store.js';

const toCsvValue = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

export const getOverview = async (_req, res) => {
  const overview = await store.getAdminDashboard();
  res.json({ overview });
};

export const getAdminProducts = async (req, res) => {
  const result = await store.listAdminProducts(req.query);
  res.json(result);
};

export const getAdminOrders = async (req, res) => {
  const result = await store.listAdminOrders(req.query);
  res.json(result);
};

export const exportOrdersCsv = async (req, res) => {
  const result = await store.listAdminOrders({
    ...req.query,
    page: 1,
    pageSize: 5000
  });
  const lines = [
    ['Order ID', 'Order Number', 'Customer', 'Email', 'Status', 'Payment Status', 'Date', 'Amount'].join(',')
  ];

  result.items.forEach((order) => {
    lines.push(
      [
        toCsvValue(order.id),
        toCsvValue(order.order_number),
        toCsvValue(order.customer?.name),
        toCsvValue(order.customer?.email),
        toCsvValue(order.delivery_status),
        toCsvValue(order.payment_status),
        toCsvValue(order.created_at),
        toCsvValue(order.total_amount)
      ].join(',')
    );
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="electromart-orders.csv"');
  res.send(lines.join('\n'));
};

export const updateAdminOrder = async (req, res) => {
  const order = await store.updateAdminOrder(req.params.id, req.body);
  res.json({ order });
};

export const getAdminUsers = async (req, res) => {
  const result = await store.listAdminUsers(req.query);
  res.json(result);
};

export const updateAdminUser = async (req, res) => {
  const user = await store.updateAdminUser(req.params.id, req.body);
  res.json({ user });
};

export const deleteAdminUser = async (req, res) => {
  const result = await store.deleteAdminUser(req.params.id);
  res.json(result);
};

export const getAdminReviews = async (req, res) => {
  const result = await store.listAdminReviews(req.query);
  res.json(result);
};

export const updateAdminReview = async (req, res) => {
  const review = await store.moderateReview(
    req.params.productId,
    req.params.reviewId,
    req.body.action
  );
  res.json({ review });
};

export const getCoupons = async (_req, res) => {
  const result = await store.listCoupons();
  res.json(result);
};

export const createCoupon = async (req, res) => {
  const coupon = await store.createCoupon(req.body);
  res.status(201).json({ coupon });
};

export const updateCoupon = async (req, res) => {
  const coupon = await store.updateCoupon(req.params.id, req.body);
  res.json({ coupon });
};

export const deleteCoupon = async (req, res) => {
  const coupon = await store.deleteCoupon(req.params.id);
  res.json({ coupon });
};

export const getInventory = async (_req, res) => {
  const inventory = await store.getAdminInventory();
  res.json(inventory);
};

export const getSettings = async (_req, res) => {
  const settings = await store.getAdminSettings();
  res.json({ settings });
};

export const updateSettings = async (req, res) => {
  const settings = await store.updateAdminSettings(req.body);
  res.json({ settings });
};
