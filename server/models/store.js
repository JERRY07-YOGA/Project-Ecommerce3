import crypto from 'crypto';
import { env, isSupabaseConfigured } from '../config/env.js';
import { supabaseAdmin, supabasePublic } from '../config/supabase.js';
import { demoProducts, demoUsers } from './demoData.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const nowIso = () => new Date().toISOString();
const slugify = (value = '') =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
const toNumber = (value, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};
const paginate = (items = [], page = 1, pageSize = 10) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / safePageSize));
  const start = (safePage - 1) * safePageSize;

  return {
    items: items.slice(start, start + safePageSize),
    page: Math.min(safePage, pages),
    pageSize: safePageSize,
    total,
    pages
  };
};
const defaultAdminSettings = {
  siteName: 'ElectroMart',
  supportEmail: 'support@electromart.dev',
  supportPhone: '+91 99999 88888',
  bannerText: 'Premium electronics, express delivery, curated deals every day.',
  footerTagline: 'Premium electronics marketplace for work, play, and home.',
  primaryColor: '#38bdf8',
  accentColor: '#14b8a6',
  instagram: 'https://instagram.com',
  twitter: 'https://x.com',
  linkedin: 'https://linkedin.com',
  youtube: 'https://youtube.com'
};
const defaultCoupons = [
  {
    id: 'cpn-welcome10',
    code: 'WELCOME10',
    discount_percent: 10,
    expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
    active: true,
    created_at: nowIso()
  }
];
const getProductStatus = (product) => {
  if (Number(product.stock || 0) <= 0) {
    return 'out-of-stock';
  }
  if (Number(product.stock || 0) <= 10) {
    return 'low-stock';
  }
  return 'active';
};
const getOrderDisplayStatus = (order) => order.delivery_status || order.status || 'Processing';
const getPaymentStatus = (order) => order.payment_status || 'Paid';
const getOrderGrandTotal = (order) => toNumber(order?.totals?.grandTotal, 0);
const buildOrderMetrics = (orders = []) =>
  orders.reduce(
    (summary, order) => {
      const total = getOrderGrandTotal(order);
      summary.revenue += total;
      summary.totalOrders += 1;
      if (!['Delivered', 'Cancelled', 'Refunded'].includes(getOrderDisplayStatus(order))) {
        summary.pendingDeliveries += 1;
      }
      return summary;
    },
    {
      revenue: 0,
      totalOrders: 0,
      pendingDeliveries: 0
    }
  );
const sortByDateDesc = (items = [], key = 'created_at') =>
  [...items].sort((a, b) => String(b?.[key] || '').localeCompare(String(a?.[key] || '')));
const isBlocked = (profile = {}) => profile.status === 'blocked';
const isSchemaMissingError = (error) =>
  /relation .* does not exist|column .* does not exist/i.test(error?.message || '');
const normalizeReview = (review = {}, index = 0, product = {}) => ({
  id: review.id || `${product.id || 'review'}-${index + 1}`,
  product_id: product.id,
  product_name: product.name,
  author: review.author || 'Verified Buyer',
  rating: toNumber(review.rating, 0),
  comment: review.comment || '',
  created_at: review.created_at || product.created_at || nowIso(),
  status: review.status || 'approved'
});

const demoState = {
  users: clone(demoUsers).map((user) => ({
    ...user,
    status: user.status || 'active',
    created_at: user.created_at || nowIso()
  })),
  sessions: new Map(),
  carts: new Map(),
  wishlists: new Map(),
  orders: [],
  coupons: clone(defaultCoupons),
  settings: clone(defaultAdminSettings)
};
const runtimeAdminFallback = {
  coupons: clone(defaultCoupons),
  settings: clone(defaultAdminSettings)
};

const matchesSearch = (product, search = '') => {
  if (!search) {
    return true;
  }

  const haystack = [
    product.name,
    product.brand,
    product.category,
    product.badge,
    ...(product.tags || [])
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(search.toLowerCase());
};

const sortProducts = (products, sort) => {
  const sorted = [...products];

  switch (sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating);
      break;
    case 'latest':
      sorted.sort((a, b) => b.created_at?.localeCompare(a.created_at || '') || 0);
      break;
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
      break;
  }

  return sorted;
};

const normalizeProfile = (profile = {}, user = {}) => ({
  id: user.id || profile.id,
  email: user.email || profile.email,
  full_name: profile.full_name || user.user_metadata?.full_name || '',
  phone: profile.phone || '',
  address: profile.address || '',
  status: profile.status || 'active',
  created_at: profile.created_at || user.created_at || nowIso(),
  role:
    profile.role ||
    (env.adminEmails.includes((user.email || '').toLowerCase()) ? 'admin' : 'customer')
});

const normalizeProductRow = (row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  brand: row.brand,
  category: row.category,
  price: Number(row.price || 0),
  oldPrice: Number(row.oldPrice ?? row.old_price ?? row.price ?? 0),
  rating: Number(row.rating || 0),
  reviewCount: Number(row.reviewCount ?? row.review_count ?? 0),
  stock: Number(row.stock || 0),
  badge: row.badge,
  trending: Boolean(row.trending),
  flashSale: Boolean(row.flashSale ?? row.flash_sale),
  bestSeller: Boolean(row.bestSeller ?? row.best_seller),
  featured: Boolean(row.featured),
  deal: Boolean(row.deal),
  shortDescription: row.shortDescription ?? row.short_description ?? '',
  description: row.description ?? '',
  delivery: row.delivery ?? '',
  tags: row.tags || [],
  visual: row.visual || {
    palette: ['#0f172a', '#2563eb', '#14b8a6'],
    accent: '#f8fafc',
    images: row.images || row.visual?.images || []
  },
  specifications: row.specifications || {},
  reviews: row.reviews || [],
  created_at: row.created_at
});

const serializeProductPayload = (payload, options = {}) => ({
  ...(options.includeId
    ? {
        id: payload.id || `prd_${crypto.randomUUID()}`
      }
    : {}),
  slug:
    payload.slug ||
    slugify(payload.name),
  name: payload.name,
  brand: payload.brand,
  category: payload.category,
  price: payload.price,
  old_price: payload.oldPrice,
  rating: payload.rating ?? 4.6,
  review_count: payload.reviewCount ?? 0,
  stock: payload.stock ?? 0,
  badge: payload.badge,
  trending: Boolean(payload.trending),
  flash_sale: Boolean(payload.flashSale),
  best_seller: Boolean(payload.bestSeller),
  featured: Boolean(payload.featured),
  deal: Boolean(payload.deal),
  short_description: payload.shortDescription,
  description: payload.description,
  delivery: payload.delivery,
  tags: payload.tags || [],
  visual: payload.visual || {},
  specifications: payload.specifications || {},
  reviews: payload.reviews || []
});

const createDemoSession = (user) => {
  const token = `demo_${crypto.randomUUID()}`;
  demoState.sessions.set(token, user.id);

  return {
    access_token: token,
    refresh_token: token,
    expires_at: Date.now() + 1000 * 60 * 60 * 24 * 7
  };
};

const getDemoUserByToken = (token) => {
  const userId = demoState.sessions.get(token);
  return demoState.users.find((user) => user.id === userId) || null;
};

const withProductDetails = (items = []) =>
  items
    .map((item) => {
      const product = demoProducts.find((entry) => entry.id === item.product_id);
      if (!product) {
        return null;
      }

      return {
        ...item,
        product
      };
    })
    .filter(Boolean);

export const store = {
  isSupabaseConfigured,

  async listProducts(filters = {}) {
    const { category, search, tag, sort } = filters;

    if (!isSupabaseConfigured) {
      let products = demoProducts.filter((product) => matchesSearch(product, search));

      if (category && category !== 'all') {
        products = products.filter((product) => product.category === category);
      }

      if (tag) {
        products = products.filter(
          (product) =>
            product.badge?.toLowerCase() === tag.toLowerCase() ||
            product.tags?.some((item) => item.toLowerCase() === tag.toLowerCase()) ||
            Boolean(product[tag])
        );
      }

      return sortProducts(products, sort);
    }

    let query = supabaseAdmin.from('products').select('*');

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(
        `name.ilike.%${search}%,brand.ilike.%${search}%,category.ilike.%${search}%`
      );
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    let products = (data || []).map(normalizeProductRow);

    if (tag) {
      products = products.filter(
        (product) =>
          product.badge?.toLowerCase() === tag.toLowerCase() ||
          product.tags?.some((item) => item.toLowerCase() === tag.toLowerCase()) ||
          Boolean(product[tag])
      );
    }

    return sortProducts(products, sort);
  },

  async getProduct(identifier) {
    if (!isSupabaseConfigured) {
      return demoProducts.find(
        (product) => product.id === identifier || product.slug === identifier
      );
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .or(`id.eq.${identifier},slug.eq.${identifier}`)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? normalizeProductRow(data) : null;
  },

  async getCategories() {
    const products = await this.listProducts();

    return [...new Set(products.map((product) => product.category))]
      .map((slug) => ({
        slug,
        name: slug
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' '),
        count: products.filter((product) => product.category === slug).length
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async signup({ email, password, fullName }) {
    if (!isSupabaseConfigured) {
      const existing = demoState.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        throw new Error('An account with this email already exists.');
      }

      const user = {
        id: `usr_${crypto.randomUUID()}`,
        full_name: fullName,
        email,
        password,
        role: env.adminEmails.includes(email.toLowerCase()) ? 'admin' : 'customer',
        status: 'active',
        phone: '',
        address: '',
        created_at: nowIso()
      };

      demoState.users.push(user);
      const session = createDemoSession(user);

      return {
        session,
        profile: normalizeProfile(user, user)
      };
    }

    const { data, error } = await supabasePublic.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) {
      throw new Error(error.message);
    }

    const session = data.session;
    const authUser = data.user;

    if (authUser) {
      const profile = {
        id: authUser.id,
        email: authUser.email,
        full_name: fullName,
        role: env.adminEmails.includes(email.toLowerCase()) ? 'admin' : 'customer'
      };

      const { error: profileError } = await supabaseAdmin.from('profiles').upsert(profile);
      if (profileError) {
        throw new Error(profileError.message);
      }
    }

    return {
      session,
      profile: authUser ? normalizeProfile({ full_name: fullName }, authUser) : null
    };
  },

  async login({ email, password }) {
    if (!isSupabaseConfigured) {
      const user = demoState.users.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
      if (!user || user.password !== password) {
        throw new Error('Invalid email or password.');
      }
      if (isBlocked(user)) {
        throw new Error('This account has been blocked. Contact support for help.');
      }

      const session = createDemoSession(user);

      return {
        session,
        profile: normalizeProfile(user, user)
      };
    }

    const { data, error } = await supabasePublic.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      throw new Error(error.message);
    }

    const authUser = data.user;
    const { data: profileRow, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (profileError) {
      throw new Error(profileError.message);
    }

    const profile = normalizeProfile(profileRow, authUser);
    if (isBlocked(profile)) {
      throw new Error('This account has been blocked. Contact support for help.');
    }

    return {
      session: data.session,
      profile
    };
  },

  async getSession(accessToken) {
    if (!accessToken) {
      return null;
    }

    if (!isSupabaseConfigured) {
      const user = getDemoUserByToken(accessToken);
      if (!user || isBlocked(user)) {
        return null;
      }
      return user
        ? {
            profile: normalizeProfile(user, user)
          }
        : null;
    }

    const {
      data: { user },
      error
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !user) {
      return null;
    }

    const { data: profileRow } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    const profile = normalizeProfile(profileRow, user);
    if (isBlocked(profile)) {
      return null;
    }

    return {
      profile
    };
  },

  async updateProfile(userId, updates) {
    if (!isSupabaseConfigured) {
      const user = demoState.users.find((entry) => entry.id === userId);
      if (!user) {
        throw new Error('User not found.');
      }

      Object.assign(user, {
        full_name: updates.full_name ?? user.full_name,
        phone: updates.phone ?? user.phone,
        address: updates.address ?? user.address
      });

      return normalizeProfile(user, user);
    }

    const payload = {
      full_name: updates.full_name,
      phone: updates.phone,
      address: updates.address
    };

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return normalizeProfile(data, data);
  },

  async getCart(userId) {
    if (!isSupabaseConfigured) {
      return withProductDetails(demoState.carts.get(userId) || []);
    }

    const { data, error } = await supabaseAdmin
      .from('cart_items')
      .select('id, product_id, quantity, products(*)')
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((item) => ({
      id: item.id,
      product_id: item.product_id,
      quantity: item.quantity,
      product: normalizeProductRow(item.products)
    }));
  },

  async syncCart(userId, items) {
    if (!isSupabaseConfigured) {
      const nextItems = items
        .filter((item) => Number(item.quantity) > 0)
        .map((item) => ({
          id: item.id || `crt_${crypto.randomUUID()}`,
          product_id: item.product_id,
          quantity: Number(item.quantity)
        }));

      demoState.carts.set(userId, nextItems);
      return withProductDetails(nextItems);
    }

    const { error: deleteError } = await supabaseAdmin
      .from('cart_items')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      throw new Error(deleteError.message);
    }

    if (!items.length) {
      return [];
    }

    const payload = items
      .filter((item) => Number(item.quantity) > 0)
      .map((item) => ({
        user_id: userId,
        product_id: item.product_id,
        quantity: Number(item.quantity)
      }));

    const { error: insertError } = await supabaseAdmin.from('cart_items').insert(payload);

    if (insertError) {
      throw new Error(insertError.message);
    }

    return this.getCart(userId);
  },

  async getWishlist(userId) {
    if (!isSupabaseConfigured) {
      return withProductDetails(demoState.wishlists.get(userId) || []).map((item) => item.product);
    }

    const { data, error } = await supabaseAdmin
      .from('wishlists')
      .select('product_id, products(*)')
      .eq('user_id', userId);

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((row) => normalizeProductRow(row.products));
  },

  async syncWishlist(userId, productIds) {
    if (!isSupabaseConfigured) {
      const entries = productIds.map((productId) => ({
        id: `wsh_${crypto.randomUUID()}`,
        product_id: productId,
        quantity: 1
      }));
      demoState.wishlists.set(userId, entries);
      return this.getWishlist(userId);
    }

    const { error: deleteError } = await supabaseAdmin
      .from('wishlists')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      throw new Error(deleteError.message);
    }

    if (!productIds.length) {
      return [];
    }

    const payload = productIds.map((productId) => ({
      user_id: userId,
      product_id: productId
    }));

    const { error: insertError } = await supabaseAdmin.from('wishlists').insert(payload);

    if (insertError) {
      throw new Error(insertError.message);
    }

    return this.getWishlist(userId);
  },

  async createOrder(userId, payload) {
    const order = {
      id: `ord_${crypto.randomUUID()}`,
      user_id: userId || null,
      order_number: `EM-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'Processing',
      created_at: nowIso(),
      items: payload.items,
      totals: payload.totals,
      shipping_address: payload.shipping_address,
      payment_method: payload.payment_method
    };

    if (!isSupabaseConfigured) {
      demoState.orders.unshift(order);
      if (userId) {
        demoState.carts.set(userId, []);
      }
      return order;
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert(order)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (userId) {
      await this.syncCart(userId, []);
    }

    return data;
  },

  async getOrders(userId) {
    if (!isSupabaseConfigured) {
      return demoState.orders.filter((order) => order.user_id === userId);
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  async getAllOrders() {
    if (!isSupabaseConfigured) {
      return demoState.orders;
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  },

  async updateOrderStatus(orderId, status) {
    if (!isSupabaseConfigured) {
      const order = demoState.orders.find((entry) => entry.id === orderId);
      if (!order) {
        throw new Error('Order not found.');
      }

      order.status = status;
      return order;
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .update({ status })
      .eq('id', orderId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },

  async createProduct(payload) {
    if (!isSupabaseConfigured) {
      const product = {
        ...payload,
        id: `prd_${crypto.randomUUID()}`,
        slug:
          payload.slug ||
          payload.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
        created_at: nowIso()
      };

      demoProducts.unshift(product);
      return product;
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .insert(serializeProductPayload(payload, { includeId: true }))
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return normalizeProductRow(data);
  },

  async updateProduct(productId, payload) {
    if (!isSupabaseConfigured) {
      const index = demoProducts.findIndex((product) => product.id === productId);
      if (index === -1) {
        throw new Error('Product not found.');
      }

      demoProducts[index] = {
        ...demoProducts[index],
        ...payload
      };

      return demoProducts[index];
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .update(serializeProductPayload(payload))
      .eq('id', productId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return normalizeProductRow(data);
  },

  async deleteProduct(productId) {
    if (!isSupabaseConfigured) {
      const index = demoProducts.findIndex((product) => product.id === productId);
      if (index === -1) {
        throw new Error('Product not found.');
      }

      const [removed] = demoProducts.splice(index, 1);
      return removed;
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .delete()
      .eq('id', productId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return normalizeProductRow(data);
  },

  async getAdminDashboard() {
    const [products, orders, users, coupons, settings] = await Promise.all([
      this.listProducts({ sort: 'latest' }),
      this.getAllOrders(),
      this.listAdminUsers({ page: 1, pageSize: 200 }),
      this.listCoupons(),
      this.getAdminSettings()
    ]);

    const metrics = buildOrderMetrics(orders);
    const revenueMap = new Map();
    const orderMap = new Map();
    const categoryMap = new Map();
    const salesByProduct = new Map();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      revenueMap.set(key, 0);
      orderMap.set(key, 0);
    }

    orders.forEach((order) => {
      const key = String(order.created_at || '').slice(0, 10);
      if (revenueMap.has(key)) {
        revenueMap.set(key, revenueMap.get(key) + getOrderGrandTotal(order));
        orderMap.set(key, orderMap.get(key) + 1);
      }

      (order.items || []).forEach((item) => {
        const current = salesByProduct.get(item.product_id) || {
          product_id: item.product_id,
          name: item.name,
          units: 0,
          revenue: 0
        };
        current.units += toNumber(item.quantity, 0);
        current.revenue += toNumber(item.total, 0);
        salesByProduct.set(item.product_id, current);
      });
    });

    products.forEach((product) => {
      const current = categoryMap.get(product.category) || {
        category: product.category,
        products: 0,
        stock: 0,
        revenue: 0
      };
      current.products += 1;
      current.stock += toNumber(product.stock, 0);
      categoryMap.set(product.category, current);
    });

    salesByProduct.forEach((entry) => {
      const product = products.find((item) => item.id === entry.product_id);
      if (product) {
        const category = categoryMap.get(product.category);
        if (category) {
          category.revenue += entry.revenue;
        }
      }
    });

    const topProducts = [...salesByProduct.values()]
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 5)
      .map((entry) => {
        const product = products.find((item) => item.id === entry.product_id);
        return {
          ...entry,
          image: product?.visual?.images?.[0] || null,
          stock: product?.stock || 0,
          category: product?.category || 'uncategorized'
        };
      });

    const outOfStock = products.filter((product) => Number(product.stock || 0) <= 0);
    const lowStock = products.filter((product) => Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 10);

    return {
      metrics: {
        totalRevenue: metrics.revenue,
        totalOrders: metrics.totalOrders,
        totalUsers: users.total,
        totalProducts: products.length,
        pendingDeliveries: metrics.pendingDeliveries,
        outOfStockProducts: outOfStock.length
      },
      charts: {
        revenue: [...revenueMap.entries()].map(([label, value]) => ({ label, value })),
        orders: [...orderMap.entries()].map(([label, value]) => ({ label, value })),
        categories: [...categoryMap.values()].sort((a, b) => b.revenue - a.revenue || b.products - a.products).slice(0, 6)
      },
      topProducts,
      recentOrders: sortByDateDesc(orders).slice(0, 6),
      spotlight: {
        lowStock,
        latestCoupons: coupons.items.slice(0, 4),
        settings
      }
    };
  },

  async listAdminProducts(params = {}) {
    const products = await this.listProducts({ sort: params.sort || 'latest' });
    const search = String(params.search || '').trim().toLowerCase();
    const category = String(params.category || '').trim().toLowerCase();
    const status = String(params.status || '').trim().toLowerCase();

    let filtered = products.filter((product) => {
      const matchesTerm =
        !search ||
        [product.name, product.brand, product.category, product.badge, ...(product.tags || [])]
          .join(' ')
          .toLowerCase()
          .includes(search);
      const matchesCategory = !category || category === 'all' || product.category.toLowerCase() === category;
      const productStatus = getProductStatus(product);
      const matchesStatus = !status || status === 'all' || productStatus === status;
      return matchesTerm && matchesCategory && matchesStatus;
    });

    if (params.sort === 'stock-asc') {
      filtered = [...filtered].sort((a, b) => a.stock - b.stock);
    } else if (params.sort === 'stock-desc') {
      filtered = [...filtered].sort((a, b) => b.stock - a.stock);
    }

    const pagination = paginate(filtered, params.page, params.pageSize || 8);
    return {
      ...pagination,
      items: pagination.items.map((product) => ({
        ...product,
        status: getProductStatus(product)
      })),
      categories: [...new Set(products.map((product) => product.category))].sort()
    };
  },

  async listAdminOrders(params = {}) {
    const orders = sortByDateDesc(await this.getAllOrders());
    const users = await this.listAdminUsers({ page: 1, pageSize: 200 });
    const userMap = new Map(users.items.map((user) => [user.id, user]));
    const search = String(params.search || '').trim().toLowerCase();
    const status = String(params.status || '').trim().toLowerCase();

    const enriched = orders.map((order) => {
      const profile = userMap.get(order.user_id);
      return {
        ...order,
        customer: {
          id: order.user_id,
          name: profile?.full_name || order.shipping_address?.fullName || 'Guest Customer',
          email: profile?.email || order.shipping_address?.email || 'guest@electromart.dev'
        },
        payment_status: getPaymentStatus(order),
        delivery_status: getOrderDisplayStatus(order),
        total_amount: getOrderGrandTotal(order)
      };
    });

    const filtered = enriched.filter((order) => {
      const matchesSearch =
        !search ||
        [order.id, order.order_number, order.customer?.name, order.customer?.email]
          .join(' ')
          .toLowerCase()
          .includes(search);
      const matchesStatus =
        !status || status === 'all' || getOrderDisplayStatus(order).toLowerCase() === status;
      return matchesSearch && matchesStatus;
    });

    return {
      ...paginate(filtered, params.page, params.pageSize || 8),
      statuses: ['Processing', 'Approved', 'Shipped', 'Delivered', 'Cancelled', 'Refunded']
    };
  },

  async updateAdminOrder(orderId, updates = {}) {
    const nextStatus = updates.status || updates.delivery_status || 'Processing';
    const order = await this.updateOrderStatus(orderId, nextStatus);
    return {
      ...order,
      payment_status: getPaymentStatus(order),
      delivery_status: getOrderDisplayStatus(order),
      total_amount: getOrderGrandTotal(order)
    };
  },

  async listAdminUsers(params = {}) {
    const search = String(params.search || '').trim().toLowerCase();

    if (!isSupabaseConfigured) {
      const orders = demoState.orders;
      const filtered = demoState.users.filter((user) =>
        !search ||
        [user.full_name, user.email, user.role, user.status].join(' ').toLowerCase().includes(search)
      );
      const pagination = paginate(sortByDateDesc(filtered), params.page, params.pageSize || 8);
      return {
        ...pagination,
        items: pagination.items.map((user) => ({
          ...normalizeProfile(user, user),
          ordersCount: orders.filter((order) => order.user_id === user.id).length
        }))
      };
    }

    let query = supabaseAdmin.from('profiles').select('*', { count: 'exact' }).order('created_at', { ascending: false });
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.max(1, Number(params.pageSize) || 8);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await query.range(from, to);

    if (error) {
      throw new Error(error.message);
    }

    const rows = data || [];
    const userIds = rows.map((row) => row.id);
    let orderCounts = new Map();
    if (userIds.length) {
      const { data: orderRows, error: orderError } = await supabaseAdmin
        .from('orders')
        .select('user_id')
        .in('user_id', userIds);
      if (orderError) {
        throw new Error(orderError.message);
      }
      orderCounts = (orderRows || []).reduce((map, row) => {
        map.set(row.user_id, (map.get(row.user_id) || 0) + 1);
        return map;
      }, new Map());
    }

    return {
      page,
      pageSize,
      total: count || 0,
      pages: Math.max(1, Math.ceil((count || 0) / pageSize)),
      items: rows.map((row) => ({
        ...normalizeProfile(row, row),
        ordersCount: orderCounts.get(row.id) || 0
      }))
    };
  },

  async updateAdminUser(userId, updates = {}) {
    const payload = {};
    if (updates.role) {
      payload.role = updates.role;
    }
    if (updates.status) {
      payload.status = updates.status;
    }

    if (!Object.keys(payload).length) {
      throw new Error('No user changes supplied.');
    }

    if (!isSupabaseConfigured) {
      const user = demoState.users.find((entry) => entry.id === userId);
      if (!user) {
        throw new Error('User not found.');
      }
      Object.assign(user, payload);
      return normalizeProfile(user, user);
    }

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return normalizeProfile(data, data);
  },

  async deleteAdminUser(userId) {
    if (!isSupabaseConfigured) {
      demoState.users = demoState.users.filter((user) => user.id !== userId);
      demoState.orders = demoState.orders.map((order) =>
        order.user_id === userId
          ? {
              ...order,
              user_id: null
            }
          : order
      );
      demoState.sessions.forEach((value, key) => {
        if (value === userId) {
          demoState.sessions.delete(key);
        }
      });
      return { success: true };
    }

    const authAdmin = supabaseAdmin.auth.admin;
    if (authAdmin?.deleteUser) {
      const { error } = await authAdmin.deleteUser(userId);
      if (error) {
        throw new Error(error.message);
      }
      return { success: true };
    }

    const { error } = await supabaseAdmin.from('profiles').delete().eq('id', userId);
    if (error) {
      throw new Error(error.message);
    }
    return { success: true };
  },

  async listAdminReviews(params = {}) {
    const products = await this.listProducts({ sort: 'latest' });
    const search = String(params.search || '').trim().toLowerCase();
    const status = String(params.status || '').trim().toLowerCase();
    const reviews = products.flatMap((product) =>
      (product.reviews || []).map((review, index) => normalizeReview(review, index, product))
    );
    const filtered = reviews.filter((review) => {
      const matchesSearch =
        !search ||
        [review.author, review.comment, review.product_name].join(' ').toLowerCase().includes(search);
      const matchesStatus = !status || status === 'all' || review.status.toLowerCase() === status;
      return matchesSearch && matchesStatus;
    });
    return paginate(sortByDateDesc(filtered), params.page, params.pageSize || 8);
  },

  async moderateReview(productId, reviewId, action = 'approved') {
    const product = await this.getProduct(productId);
    if (!product) {
      throw new Error('Product not found.');
    }

    const nextReviews = (product.reviews || []).map((review, index) => normalizeReview(review, index, product));
    const reviewIndex = nextReviews.findIndex((review) => review.id === reviewId);
    if (reviewIndex === -1) {
      throw new Error('Review not found.');
    }

    if (action === 'delete') {
      nextReviews.splice(reviewIndex, 1);
    } else if (action === 'spam') {
      nextReviews[reviewIndex].status = 'spam';
    } else if (action === 'hidden') {
      nextReviews[reviewIndex].status = 'hidden';
    } else {
      nextReviews[reviewIndex].status = 'approved';
    }

    const payload = nextReviews.map((review) => ({
      author: review.author,
      rating: review.rating,
      comment: review.comment,
      created_at: review.created_at,
      status: review.status
    }));

    if (!isSupabaseConfigured) {
      const index = demoProducts.findIndex((entry) => entry.id === productId);
      demoProducts[index].reviews = payload;
      demoProducts[index].reviewCount = payload.length;
      demoProducts[index].rating = payload.length
        ? payload.reduce((sum, review) => sum + toNumber(review.rating, 0), 0) / payload.length
        : 0;
      return normalizeReview(payload[reviewIndex] || {}, reviewIndex, demoProducts[index]);
    }

    const { error } = await supabaseAdmin
      .from('products')
      .update({
        reviews: payload,
        review_count: payload.length,
        rating: payload.length
          ? payload.reduce((sum, review) => sum + toNumber(review.rating, 0), 0) / payload.length
          : 0
      })
      .eq('id', productId);

    if (error) {
      throw new Error(error.message);
    }

    return payload[reviewIndex] ? normalizeReview(payload[reviewIndex], reviewIndex, product) : null;
  },

  async listCoupons() {
    if (!isSupabaseConfigured) {
      return { items: sortByDateDesc(demoState.coupons) };
    }

    const { data, error } = await supabaseAdmin
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (isSchemaMissingError(error)) {
        return { items: sortByDateDesc(runtimeAdminFallback.coupons) };
      }
      throw new Error(error.message);
    }

    return { items: data || [] };
  },

  async createCoupon(payload) {
    const coupon = {
      id: payload.id || `cpn_${crypto.randomUUID()}`,
      code: String(payload.code || '').trim().toUpperCase(),
      discount_percent: toNumber(payload.discount_percent, 0),
      expires_at: payload.expires_at,
      active: payload.active !== false,
      created_at: payload.created_at || nowIso()
    };

    if (!isSupabaseConfigured) {
      demoState.coupons.unshift(coupon);
      return coupon;
    }

    const { data, error } = await supabaseAdmin.from('coupons').insert(coupon).select('*').single();
    if (error) {
      if (isSchemaMissingError(error)) {
        runtimeAdminFallback.coupons.unshift(coupon);
        return coupon;
      }
      throw new Error(error.message);
    }
    return data;
  },

  async updateCoupon(couponId, payload) {
    if (!isSupabaseConfigured) {
      const index = demoState.coupons.findIndex((coupon) => coupon.id === couponId);
      if (index === -1) {
        throw new Error('Coupon not found.');
      }
      demoState.coupons[index] = {
        ...demoState.coupons[index],
        ...payload,
        code: String(payload.code || demoState.coupons[index].code).trim().toUpperCase()
      };
      return demoState.coupons[index];
    }

    const { data, error } = await supabaseAdmin
      .from('coupons')
      .update({
        ...payload,
        ...(payload.code ? { code: String(payload.code).trim().toUpperCase() } : {})
      })
      .eq('id', couponId)
      .select('*')
      .single();

    if (error) {
      if (isSchemaMissingError(error)) {
        const index = runtimeAdminFallback.coupons.findIndex((coupon) => coupon.id === couponId);
        if (index === -1) {
          throw new Error('Coupon not found.');
        }
        runtimeAdminFallback.coupons[index] = {
          ...runtimeAdminFallback.coupons[index],
          ...payload
        };
        return runtimeAdminFallback.coupons[index];
      }
      throw new Error(error.message);
    }

    return data;
  },

  async deleteCoupon(couponId) {
    if (!isSupabaseConfigured) {
      const index = demoState.coupons.findIndex((coupon) => coupon.id === couponId);
      if (index === -1) {
        throw new Error('Coupon not found.');
      }
      const [coupon] = demoState.coupons.splice(index, 1);
      return coupon;
    }

    const { data, error } = await supabaseAdmin
      .from('coupons')
      .delete()
      .eq('id', couponId)
      .select('*')
      .single();

    if (error) {
      if (isSchemaMissingError(error)) {
        const index = runtimeAdminFallback.coupons.findIndex((coupon) => coupon.id === couponId);
        if (index === -1) {
          throw new Error('Coupon not found.');
        }
        const [coupon] = runtimeAdminFallback.coupons.splice(index, 1);
        return coupon;
      }
      throw new Error(error.message);
    }

    return data;
  },

  async getAdminInventory() {
    const products = await this.listProducts({ sort: 'stock-asc' });
    const items = products.map((product) => ({
      ...product,
      status: getProductStatus(product)
    }));
    return {
      overview: {
        totalSkus: items.length,
        lowStock: items.filter((product) => product.status === 'low-stock').length,
        outOfStock: items.filter((product) => product.status === 'out-of-stock').length,
        stockValue: items.reduce((sum, product) => sum + product.price * product.stock, 0)
      },
      items
    };
  },

  async getAdminSettings() {
    if (!isSupabaseConfigured) {
      return clone(demoState.settings);
    }

    const { data, error } = await supabaseAdmin
      .from('site_settings')
      .select('*')
      .eq('key', 'website')
      .maybeSingle();

    if (error) {
      if (isSchemaMissingError(error)) {
        return clone(runtimeAdminFallback.settings);
      }
      throw new Error(error.message);
    }

    return {
      ...defaultAdminSettings,
      ...(data?.value || {})
    };
  },

  async updateAdminSettings(payload = {}) {
    const nextSettings = {
      ...defaultAdminSettings,
      ...payload
    };

    if (!isSupabaseConfigured) {
      demoState.settings = nextSettings;
      return clone(demoState.settings);
    }

    const { error } = await supabaseAdmin.from('site_settings').upsert({
      key: 'website',
      value: nextSettings,
      updated_at: nowIso()
    });

    if (error) {
      if (isSchemaMissingError(error)) {
        runtimeAdminFallback.settings = nextSettings;
        return clone(runtimeAdminFallback.settings);
      }
      throw new Error(error.message);
    }

    return nextSettings;
  }
};
