import { mockApi } from './mockApi.js';

const apiBase = '/api';

const toQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
};

const parseJson = async (response) => {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
};

const request = async (path, options = {}, session = null) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers
  });

  return parseJson(response);
};

const fallback = async (method, ...args) => mockApi[method](...args);

export const api = {
  getProducts: async (params) => {
    try {
      return await request(`/products${toQuery(params)}`);
    } catch (_error) {
      return fallback('getProducts', params);
    }
  },
  getProduct: async (identifier) => {
    try {
      return await request(`/products/${identifier}`);
    } catch (_error) {
      return fallback('getProduct', identifier);
    }
  },
  getCategories: async () => {
    try {
      return await request('/products/categories');
    } catch (_error) {
      return fallback('getCategories');
    }
  },
  signup: async (payload) => {
    try {
      return await request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) });
    } catch (_error) {
      return fallback('signup', payload);
    }
  },
  login: async (payload) => {
    try {
      return await request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    } catch (_error) {
      return fallback('login', payload);
    }
  },
  getSession: async (session) => {
    try {
      return await request('/auth/session', {}, session);
    } catch (_error) {
      return fallback('getSession', session);
    }
  },
  updateProfile: async (payload, session) => {
    try {
      return await request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateProfile', payload, session);
    }
  },
  syncCart: async (items, session) => {
    try {
      return await request('/cart/sync', { method: 'PUT', body: JSON.stringify({ items }) }, session);
    } catch (_error) {
      return fallback('syncCart', items, session);
    }
  },
  getCart: async (session) => {
    try {
      return await request('/cart', {}, session);
    } catch (_error) {
      return fallback('getCart', session);
    }
  },
  syncWishlist: async (productIds, session) => {
    try {
      return await request('/wishlist/sync', { method: 'PUT', body: JSON.stringify({ productIds }) }, session);
    } catch (_error) {
      return fallback('syncWishlist', productIds, session);
    }
  },
  getWishlist: async (session) => {
    try {
      return await request('/wishlist', {}, session);
    } catch (_error) {
      return fallback('getWishlist', session);
    }
  },
  getOrders: async (session) => {
    try {
      return await request('/orders', {}, session);
    } catch (_error) {
      return fallback('getOrders', session);
    }
  },
  createOrder: async (payload, session) => {
    try {
      return await request('/orders', { method: 'POST', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('createOrder', payload, session);
    }
  },
  getAllOrders: async (session) => {
    try {
      return await request('/orders/admin/all', {}, session);
    } catch (_error) {
      return fallback('getAllOrders', session);
    }
  },
  updateOrderStatus: async (id, status, session) => {
    try {
      return await request(`/orders/admin/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, session);
    } catch (_error) {
      return fallback('updateOrderStatus', id, status, session);
    }
  },
  createProduct: async (payload, session) => {
    try {
      return await request('/products', { method: 'POST', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('createProduct', payload, session);
    }
  },
  updateProduct: async (id, payload, session) => {
    try {
      return await request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateProduct', id, payload, session);
    }
  },
  deleteProduct: async (id, session) => {
    try {
      return await request(`/products/${id}`, { method: 'DELETE' }, session);
    } catch (_error) {
      return fallback('deleteProduct', id, session);
    }
  },
  getAdminOverview: async (session) => {
    try {
      return await request('/admin/overview', {}, session);
    } catch (_error) {
      return fallback('getAdminOverview', session);
    }
  },
  getAdminProducts: async (params, session) => {
    try {
      return await request(`/admin/products${toQuery(params)}`, {}, session);
    } catch (_error) {
      return fallback('getAdminProducts', params, session);
    }
  },
  getAdminOrders: async (params, session) => {
    try {
      return await request(`/admin/orders${toQuery(params)}`, {}, session);
    } catch (_error) {
      return fallback('getAdminOrders', params, session);
    }
  },
  updateAdminOrder: async (id, payload, session) => {
    try {
      return await request(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateAdminOrder', id, payload, session);
    }
  },
  exportAdminOrdersCsv: async (session) => {
    try {
      const response = await fetch('/api/admin/orders/export', {
        headers: session?.access_token
          ? {
              Authorization: `Bearer ${session.access_token}`
            }
          : {}
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Unable to export orders.');
      }
      return await response.text();
    } catch (_error) {
      return fallback('exportAdminOrdersCsv', session);
    }
  },
  getAdminUsers: async (params, session) => {
    try {
      return await request(`/admin/users${toQuery(params)}`, {}, session);
    } catch (_error) {
      return fallback('getAdminUsers', params, session);
    }
  },
  updateAdminUser: async (id, payload, session) => {
    try {
      return await request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateAdminUser', id, payload, session);
    }
  },
  deleteAdminUser: async (id, session) => {
    try {
      return await request(`/admin/users/${id}`, { method: 'DELETE' }, session);
    } catch (_error) {
      return fallback('deleteAdminUser', id, session);
    }
  },
  getAdminReviews: async (params, session) => {
    try {
      return await request(`/admin/reviews${toQuery(params)}`, {}, session);
    } catch (_error) {
      return fallback('getAdminReviews', params, session);
    }
  },
  updateAdminReview: async (productId, reviewId, action, session) => {
    try {
      return await request(`/admin/reviews/${productId}/${reviewId}`, { method: 'PATCH', body: JSON.stringify({ action }) }, session);
    } catch (_error) {
      return fallback('updateAdminReview', productId, reviewId, action, session);
    }
  },
  getCoupons: async (session) => {
    try {
      return await request('/admin/coupons', {}, session);
    } catch (_error) {
      return fallback('getCoupons', session);
    }
  },
  createCoupon: async (payload, session) => {
    try {
      return await request('/admin/coupons', { method: 'POST', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('createCoupon', payload, session);
    }
  },
  updateCoupon: async (id, payload, session) => {
    try {
      return await request(`/admin/coupons/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateCoupon', id, payload, session);
    }
  },
  deleteCoupon: async (id, session) => {
    try {
      return await request(`/admin/coupons/${id}`, { method: 'DELETE' }, session);
    } catch (_error) {
      return fallback('deleteCoupon', id, session);
    }
  },
  getAdminInventory: async (session) => {
    try {
      return await request('/admin/inventory', {}, session);
    } catch (_error) {
      return fallback('getAdminInventory', session);
    }
  },
  getAdminSettings: async (session) => {
    try {
      return await request('/admin/settings', {}, session);
    } catch (_error) {
      return fallback('getAdminSettings', session);
    }
  },
  updateAdminSettings: async (payload, session) => {
    try {
      return await request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }, session);
    } catch (_error) {
      return fallback('updateAdminSettings', payload, session);
    }
  },
  health: async () => {
    try {
      return await request('/health');
    } catch (_error) {
      return fallback('health');
    }
  }
};
