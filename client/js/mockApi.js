import { fallbackCategories, fallbackProducts } from './fallbackCatalog.js';

const KEYS = {
  products: 'electromart_mock_products',
  users: 'electromart_mock_users',
  sessions: 'electromart_mock_sessions',
  orders: 'electromart_mock_orders',
  carts: 'electromart_mock_carts',
  wishlists: 'electromart_mock_wishlists',
  coupons: 'electromart_mock_coupons',
  settings: 'electromart_mock_settings'
};

const seedUsers = [
  {
    id: 'usr-admin-electromart',
    full_name: 'ElectroMart Admin',
    email: 'admin@electromart.dev',
    password: 'Admin@123',
    role: 'admin',
    status: 'active',
    phone: '+91 99999 88888',
    address: '22 Skyline Plaza, Bengaluru',
    created_at: new Date().toISOString()
  }
];
const defaultCoupons = [
  {
    id: 'cpn-welcome10',
    code: 'WELCOME10',
    discount_percent: 10,
    expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
    active: true,
    created_at: new Date().toISOString()
  }
];
const defaultSettings = {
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

const clone = (value) => JSON.parse(JSON.stringify(value));
const read = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_error) {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const uuid = () => (crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(16).slice(2)}`);
const nowIso = () => new Date().toISOString();
const slugify = (value = '') => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const paginate = (items = [], page = 1, pageSize = 8) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || 8);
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
const getProductStatus = (product) => {
  if (Number(product.stock || 0) <= 0) return 'out-of-stock';
  if (Number(product.stock || 0) <= 10) return 'low-stock';
  return 'active';
};
const getOrderGrandTotal = (order) => Number(order?.totals?.grandTotal || 0);
const sortByDateDesc = (items = []) =>
  [...items].sort((a, b) => String(b?.created_at || '').localeCompare(String(a?.created_at || '')));

const ensure = () => {
  if (!read(KEYS.products, null)) write(KEYS.products, clone(fallbackProducts));
  if (!read(KEYS.users, null)) write(KEYS.users, clone(seedUsers));
  if (!read(KEYS.sessions, null)) write(KEYS.sessions, []);
  if (!read(KEYS.orders, null)) write(KEYS.orders, []);
  if (!read(KEYS.carts, null)) write(KEYS.carts, {});
  if (!read(KEYS.wishlists, null)) write(KEYS.wishlists, {});
  if (!read(KEYS.coupons, null)) write(KEYS.coupons, clone(defaultCoupons));
  if (!read(KEYS.settings, null)) write(KEYS.settings, clone(defaultSettings));
};

const publicUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  role: user.role || 'customer',
  status: user.status || 'active',
  phone: user.phone || '',
  address: user.address || '',
  created_at: user.created_at || nowIso()
});

const getTokenUser = (session) => {
  ensure();
  const token = session?.access_token;
  if (!token) return null;
  const tokenRow = read(KEYS.sessions, []).find((entry) => entry.token === token);
  if (!tokenRow) return null;
  return read(KEYS.users, seedUsers).find((user) => user.id === tokenRow.userId) || null;
};

const withProducts = (items = []) => {
  const products = read(KEYS.products, fallbackProducts);
  return items
    .map((item) => ({
      ...item,
      product: products.find((product) => product.id === item.product_id)
    }))
    .filter((item) => item.product);
};

const sortProducts = (products, sort) => {
  const list = [...products];
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (sort === 'latest') list.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  if (!sort || sort === 'featured') list.sort((a, b) => Number(b.featured) - Number(a.featured));
  return list;
};

export const mockApi = {
  async getProducts(params = {}) {
    ensure();
    let products = read(KEYS.products, fallbackProducts);
    if (params.category && params.category !== 'all') {
      products = products.filter((product) => product.category === params.category);
    }
    if (params.search || params.q) {
      const term = String(params.search || params.q).toLowerCase();
      products = products.filter((product) =>
        [product.name, product.brand, product.category, ...(product.tags || [])].join(' ').toLowerCase().includes(term)
      );
    }
    if (params.tag) {
      products = products.filter((product) => Boolean(product[params.tag]) || product.badge?.toLowerCase() === String(params.tag).toLowerCase());
    }
    return {
      products: sortProducts(products, params.sort),
      total: products.length
    };
  },

  async getProduct(identifier) {
    ensure();
    const products = read(KEYS.products, fallbackProducts);
    const product = products.find((item) => item.id === identifier || item.slug === identifier);
    if (!product) throw new Error('Product not found.');
    return {
      product,
      related: products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4)
    };
  },

  async getCategories() {
    ensure();
    const products = read(KEYS.products, fallbackProducts);
    const categories = [...new Set(products.map((product) => product.category))]
      .map((slug) => ({
        slug,
        name: slug
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' '),
        count: products.filter((product) => product.category === slug).length
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { categories: categories.length ? categories : fallbackCategories };
  },

  async signup(payload) {
    ensure();
    const users = read(KEYS.users, seedUsers);
    if (users.some((user) => user.email.toLowerCase() === String(payload.email).toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const user = {
      id: `usr_${uuid()}`,
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
      role: payload.email.toLowerCase() === 'admin@electromart.dev' ? 'admin' : 'customer',
      status: 'active',
      phone: '',
      address: '',
      created_at: nowIso()
    };
    users.push(user);
    write(KEYS.users, users);
    return this.login(payload);
  },

  async login(payload) {
    ensure();
    const user = read(KEYS.users, seedUsers).find(
      (entry) => entry.email.toLowerCase() === String(payload.email).toLowerCase() && entry.password === payload.password
    );
    if (!user) throw new Error('Invalid email or password.');
    if (user.status === 'blocked') throw new Error('This account has been blocked. Contact support for help.');
    const token = `mock_${uuid()}`;
    const sessions = read(KEYS.sessions, []);
    sessions.push({ token, userId: user.id });
    write(KEYS.sessions, sessions);
    return {
      message: 'Login successful.',
      session: {
        access_token: token,
        refresh_token: token,
        expires_at: Date.now() + 1000 * 60 * 60 * 24 * 7
      },
      profile: publicUser(user)
    };
  },

  async getSession(session) {
    const user = getTokenUser(session);
    if (user?.status === 'blocked') throw new Error('Session expired or unavailable.');
    if (!user) throw new Error('Session expired or unavailable.');
    return { profile: publicUser(user) };
  },

  async updateProfile(payload, session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) throw new Error('Authentication required.');
    const users = read(KEYS.users, seedUsers);
    const index = users.findIndex((entry) => entry.id === user.id);
    users[index] = { ...users[index], ...payload };
    write(KEYS.users, users);
    return { profile: publicUser(users[index]) };
  },

  async syncCart(items, session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) return { items: withProducts(items) };
    const carts = read(KEYS.carts, {});
    carts[user.id] = items;
    write(KEYS.carts, carts);
    return { items: withProducts(items) };
  },

  async getCart(session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) return { items: [] };
    const carts = read(KEYS.carts, {});
    return { items: withProducts(carts[user.id] || []) };
  },

  async syncWishlist(productIds, session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) {
      const products = read(KEYS.products, fallbackProducts).filter((product) => productIds.includes(product.id));
      return { products };
    }
    const wishlists = read(KEYS.wishlists, {});
    wishlists[user.id] = productIds;
    write(KEYS.wishlists, wishlists);
    const products = read(KEYS.products, fallbackProducts).filter((product) => productIds.includes(product.id));
    return { products };
  },

  async getWishlist(session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) return { products: [] };
    const wishlists = read(KEYS.wishlists, {});
    const ids = wishlists[user.id] || [];
    return { products: read(KEYS.products, fallbackProducts).filter((product) => ids.includes(product.id)) };
  },

  async getOrders(session) {
    ensure();
    const user = getTokenUser(session);
    if (!user) return { orders: [] };
    return { orders: read(KEYS.orders, []).filter((order) => order.user_id === user.id) };
  },

  async createOrder(payload, session) {
    ensure();
    const user = getTokenUser(session);
    const orders = read(KEYS.orders, []);
    const order = {
      id: `ord_${uuid()}`,
      user_id: user?.id || null,
      order_number: `EM-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'Processing',
      created_at: nowIso(),
      items: payload.items,
      totals: payload.totals,
      shipping_address: payload.shipping_address,
      payment_method: payload.payment_method
    };
    orders.unshift(order);
    write(KEYS.orders, orders);
    if (user) {
      const carts = read(KEYS.carts, {});
      carts[user.id] = [];
      write(KEYS.carts, carts);
    }
    return { order };
  },

  async getAllOrders(session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    return { orders: read(KEYS.orders, []) };
  },

  async updateOrderStatus(id, status, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const orders = read(KEYS.orders, []);
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) throw new Error('Order not found.');
    orders[index].status = status;
    write(KEYS.orders, orders);
    return { order: orders[index] };
  },

  async createProduct(payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const product = {
      ...payload,
      id: `prd_${uuid()}`,
      slug: payload.slug || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      reviews: payload.reviews || [],
      reviewCount: payload.reviewCount || 0,
      rating: payload.rating || 4.6
    };
    products.unshift(product);
    write(KEYS.products, products);
    return { product };
  },

  async updateProduct(id, payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const index = products.findIndex((product) => product.id === id);
    if (index === -1) throw new Error('Product not found.');
    products[index] = { ...products[index], ...payload };
    write(KEYS.products, products);
    return { product: products[index] };
  },

  async deleteProduct(id, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const index = products.findIndex((product) => product.id === id);
    if (index === -1) throw new Error('Product not found.');
    const [product] = products.splice(index, 1);
    write(KEYS.products, products);
    return { product };
  },

  async getAdminOverview(session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const orders = sortByDateDesc(read(KEYS.orders, []));
    const users = read(KEYS.users, seedUsers);
    const coupons = read(KEYS.coupons, defaultCoupons);
    const settings = read(KEYS.settings, defaultSettings);
    const revenue = orders.reduce((sum, order) => sum + getOrderGrandTotal(order), 0);
    const revenueSeries = [];
    const orderSeries = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      const dayOrders = orders.filter((order) => String(order.created_at || '').slice(0, 10) === key);
      revenueSeries.push({
        label: key,
        value: dayOrders.reduce((sum, order) => sum + getOrderGrandTotal(order), 0)
      });
      orderSeries.push({
        label: key,
        value: dayOrders.length
      });
    }

    const topProducts = products
      .map((product) => ({
        product_id: product.id,
        name: product.name,
        units: orders.reduce(
          (sum, order) =>
            sum +
            (order.items || [])
              .filter((item) => item.product_id === product.id)
              .reduce((inner, item) => inner + Number(item.quantity || 0), 0),
          0
        ),
        revenue: orders.reduce(
          (sum, order) =>
            sum +
            (order.items || [])
              .filter((item) => item.product_id === product.id)
              .reduce((inner, item) => inner + Number(item.total || 0), 0),
          0
        ),
        category: product.category,
        stock: product.stock
      }))
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 5);

    const categories = [...new Set(products.map((product) => product.category))].map((category) => ({
      category,
      products: products.filter((product) => product.category === category).length,
      stock: products.filter((product) => product.category === category).reduce((sum, product) => sum + Number(product.stock || 0), 0),
      revenue: topProducts
        .filter((product) => product.category === category)
        .reduce((sum, product) => sum + product.revenue, 0)
    }));

    return {
      overview: {
        metrics: {
          totalRevenue: revenue,
          totalOrders: orders.length,
          totalUsers: users.length,
          totalProducts: products.length,
          pendingDeliveries: orders.filter((order) => !['Delivered', 'Cancelled', 'Refunded'].includes(order.status)).length,
          outOfStockProducts: products.filter((product) => Number(product.stock || 0) <= 0).length
        },
        charts: {
          revenue: revenueSeries,
          orders: orderSeries,
          categories
        },
        topProducts,
        recentOrders: orders.slice(0, 6).map((order) => ({
          ...order,
          customer: {
            id: order.user_id,
            name: order.shipping_address?.fullName || 'Guest Customer',
            email: order.shipping_address?.email || 'guest@electromart.dev'
          },
          payment_status: 'Paid',
          delivery_status: order.status,
          total_amount: getOrderGrandTotal(order)
        })),
        spotlight: {
          lowStock: products.filter((product) => Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 10),
          latestCoupons: coupons.slice(0, 4),
          settings
        }
      }
    };
  },

  async getAdminProducts(params = {}, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = sortProducts(read(KEYS.products, fallbackProducts), params.sort);
    const search = String(params.search || '').toLowerCase();
    const category = String(params.category || '').toLowerCase();
    const status = String(params.status || '').toLowerCase();
    const filtered = products.filter((product) => {
      const matchesSearch =
        !search ||
        [product.name, product.brand, product.category, product.badge, ...(product.tags || [])]
          .join(' ')
          .toLowerCase()
          .includes(search);
      const matchesCategory = !category || category === 'all' || product.category.toLowerCase() === category;
      const matchesStatus = !status || status === 'all' || getProductStatus(product) === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });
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

  async getAdminOrders(params = {}, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const orders = sortByDateDesc(read(KEYS.orders, []));
    const users = read(KEYS.users, seedUsers);
    const search = String(params.search || '').toLowerCase();
    const status = String(params.status || '').toLowerCase();
    const filtered = orders
      .map((order) => {
        const customer = users.find((entry) => entry.id === order.user_id);
        return {
          ...order,
          customer: {
            id: order.user_id,
            name: customer?.full_name || order.shipping_address?.fullName || 'Guest Customer',
            email: customer?.email || order.shipping_address?.email || 'guest@electromart.dev'
          },
          payment_status: 'Paid',
          delivery_status: order.status,
          total_amount: getOrderGrandTotal(order)
        };
      })
      .filter((order) => {
        const matchesSearch =
          !search ||
          [order.id, order.order_number, order.customer.name, order.customer.email]
            .join(' ')
            .toLowerCase()
            .includes(search);
        const matchesStatus = !status || status === 'all' || order.delivery_status.toLowerCase() === status;
        return matchesSearch && matchesStatus;
      });
    return {
      ...paginate(filtered, params.page, params.pageSize || 8),
      statuses: ['Processing', 'Approved', 'Shipped', 'Delivered', 'Cancelled', 'Refunded']
    };
  },

  async updateAdminOrder(id, payload, session) {
    return this.updateOrderStatus(id, payload.status || payload.delivery_status || 'Processing', session);
  },

  async exportAdminOrdersCsv(session) {
    const result = await this.getAdminOrders({ page: 1, pageSize: 5000 }, session);
    const lines = [['Order ID', 'Order Number', 'Customer', 'Email', 'Status', 'Date', 'Amount'].join(',')];
    result.items.forEach((order) => {
      lines.push(
        [
          order.id,
          order.order_number,
          order.customer.name,
          order.customer.email,
          order.delivery_status,
          order.created_at,
          order.total_amount
        ]
          .map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`)
          .join(',')
      );
    });
    return lines.join('\n');
  },

  async getAdminUsers(params = {}, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const users = sortByDateDesc(read(KEYS.users, seedUsers));
    const orders = read(KEYS.orders, []);
    const search = String(params.search || '').toLowerCase();
    const filtered = users.filter((entry) =>
      !search || [entry.full_name, entry.email, entry.role, entry.status].join(' ').toLowerCase().includes(search)
    );
    const pagination = paginate(filtered, params.page, params.pageSize || 8);
    return {
      ...pagination,
      items: pagination.items.map((entry) => ({
        ...publicUser(entry),
        ordersCount: orders.filter((order) => order.user_id === entry.id).length
      }))
    };
  },

  async updateAdminUser(id, payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const users = read(KEYS.users, seedUsers);
    const index = users.findIndex((entry) => entry.id === id);
    if (index === -1) throw new Error('User not found.');
    users[index] = {
      ...users[index],
      ...payload
    };
    write(KEYS.users, users);
    return { user: publicUser(users[index]) };
  },

  async deleteAdminUser(id, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const users = read(KEYS.users, seedUsers).filter((entry) => entry.id !== id);
    write(KEYS.users, users);
    return { success: true };
  },

  async getAdminReviews(params = {}, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const reviews = products.flatMap((product) =>
      (product.reviews || []).map((review, index) => ({
        id: review.id || `${product.id}-${index + 1}`,
        product_id: product.id,
        product_name: product.name,
        author: review.author || 'Verified Buyer',
        rating: Number(review.rating || 0),
        comment: review.comment || '',
        status: review.status || 'approved',
        created_at: review.created_at || product.created_at || nowIso()
      }))
    );
    const search = String(params.search || '').toLowerCase();
    const status = String(params.status || '').toLowerCase();
    const filtered = reviews.filter((review) => {
      const matchesSearch =
        !search || [review.author, review.comment, review.product_name].join(' ').toLowerCase().includes(search);
      const matchesStatus = !status || status === 'all' || review.status.toLowerCase() === status;
      return matchesSearch && matchesStatus;
    });
    return paginate(sortByDateDesc(filtered), params.page, params.pageSize || 8);
  },

  async updateAdminReview(productId, reviewId, action, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const products = read(KEYS.products, fallbackProducts);
    const productIndex = products.findIndex((product) => product.id === productId);
    if (productIndex === -1) throw new Error('Product not found.');
    const reviews = (products[productIndex].reviews || []).map((review, index) => ({
      ...review,
      id: review.id || `${productId}-${index + 1}`,
      status: review.status || 'approved'
    }));
    const reviewIndex = reviews.findIndex((review) => review.id === reviewId);
    if (reviewIndex === -1) throw new Error('Review not found.');
    if (action === 'delete') {
      reviews.splice(reviewIndex, 1);
    } else if (action === 'spam') {
      reviews[reviewIndex].status = 'spam';
    } else if (action === 'hidden') {
      reviews[reviewIndex].status = 'hidden';
    } else {
      reviews[reviewIndex].status = 'approved';
    }
    products[productIndex].reviews = reviews.map(({ id, ...review }) => review);
    products[productIndex].reviewCount = products[productIndex].reviews.length;
    write(KEYS.products, products);
    return { review: reviews[reviewIndex] || null };
  },

  async getCoupons(session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    return { items: sortByDateDesc(read(KEYS.coupons, defaultCoupons)) };
  },

  async createCoupon(payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const coupons = read(KEYS.coupons, defaultCoupons);
    const coupon = {
      id: `cpn_${uuid()}`,
      code: String(payload.code || '').trim().toUpperCase(),
      discount_percent: Number(payload.discount_percent || 0),
      expires_at: payload.expires_at,
      active: payload.active !== false,
      created_at: nowIso()
    };
    coupons.unshift(coupon);
    write(KEYS.coupons, coupons);
    return { coupon };
  },

  async updateCoupon(id, payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const coupons = read(KEYS.coupons, defaultCoupons);
    const index = coupons.findIndex((coupon) => coupon.id === id);
    if (index === -1) throw new Error('Coupon not found.');
    coupons[index] = {
      ...coupons[index],
      ...payload,
      ...(payload.code ? { code: String(payload.code).trim().toUpperCase() } : {})
    };
    write(KEYS.coupons, coupons);
    return { coupon: coupons[index] };
  },

  async deleteCoupon(id, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const coupons = read(KEYS.coupons, defaultCoupons);
    const index = coupons.findIndex((coupon) => coupon.id === id);
    if (index === -1) throw new Error('Coupon not found.');
    const [coupon] = coupons.splice(index, 1);
    write(KEYS.coupons, coupons);
    return { coupon };
  },

  async getAdminInventory(session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const items = read(KEYS.products, fallbackProducts).map((product) => ({
      ...product,
      status: getProductStatus(product)
    }));
    return {
      overview: {
        totalSkus: items.length,
        lowStock: items.filter((product) => product.status === 'low-stock').length,
        outOfStock: items.filter((product) => product.status === 'out-of-stock').length,
        stockValue: items.reduce((sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0), 0)
      },
      items
    };
  },

  async getAdminSettings(session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    return { settings: read(KEYS.settings, defaultSettings) };
  },

  async updateAdminSettings(payload, session) {
    const user = getTokenUser(session);
    if (!user || user.role !== 'admin') throw new Error('Admin access required.');
    const settings = {
      ...read(KEYS.settings, defaultSettings),
      ...payload
    };
    write(KEYS.settings, settings);
    return { settings };
  },

  async health() {
    ensure();
    return {
      name: 'ElectroMart Mock API',
      status: 'ok',
      supabase: 'client-demo'
    };
  }
};
