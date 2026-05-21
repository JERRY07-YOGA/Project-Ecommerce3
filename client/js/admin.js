import { api } from './api.js';
import { buildProductArt, formatCurrency, titleCase } from './ui.js';
import { clearSession, getState, setSession } from './store.js';

const sectionMeta = {
  dashboard: {
    title: 'Operational Command Center',
    copy: 'Track revenue, orders, catalog health, and admin alerts from one premium workspace.',
    icon: 'ri-dashboard-line',
    searchable: false
  },
  products: {
    title: 'Product Management',
    copy: 'Create, edit, search, filter, and bulk manage your storefront catalog without leaving the dashboard.',
    icon: 'ri-shopping-bag-3-line',
    searchable: true
  },
  orders: {
    title: 'Order Management',
    copy: 'Review incoming purchases, update delivery status, inspect order details, and export finance-ready CSVs.',
    icon: 'ri-file-list-3-line',
    searchable: true
  },
  users: {
    title: 'User Management',
    copy: 'Monitor customer accounts, adjust roles, review order activity, and block abusive shoppers.',
    icon: 'ri-group-line',
    searchable: true
  },
  analytics: {
    title: 'Performance Analytics',
    copy: 'Understand revenue movement, order momentum, and category contribution through visual trends.',
    icon: 'ri-line-chart-line',
    searchable: false
  },
  reviews: {
    title: 'Review Moderation',
    copy: 'Approve trusted feedback, hide spam, and protect product detail pages with clean moderation workflows.',
    icon: 'ri-chat-review-line',
    searchable: true
  },
  coupons: {
    title: 'Coupons And Promotions',
    copy: 'Launch promotional codes, keep expiry dates in view, and manage the offer stack cleanly.',
    icon: 'ri-coupon-3-line',
    searchable: false
  },
  inventory: {
    title: 'Inventory Monitoring',
    copy: 'Watch low stock signals, out-of-stock blockers, and total inventory value across the catalog.',
    icon: 'ri-archive-stack-line',
    searchable: false
  },
  settings: {
    title: 'Website Settings',
    copy: 'Control visible store details such as brand banner copy, support channels, footer links, and theme accents.',
    icon: 'ri-settings-3-line',
    searchable: false
  }
};

const state = {
  session: null,
  activeSection: window.location.hash.replace('#', '') || 'dashboard',
  overview: null,
  products: null,
  orders: null,
  users: null,
  reviews: null,
  coupons: null,
  inventory: null,
  settings: null,
  charts: {},
  selectedProducts: new Set(),
  filters: {
    products: { page: 1, pageSize: 8, search: '', category: 'all', status: 'all', sort: 'latest' },
    orders: { page: 1, pageSize: 8, search: '', status: 'all' },
    users: { page: 1, pageSize: 8, search: '' },
    reviews: { page: 1, pageSize: 8, search: '', status: 'all' }
  }
};

const contentRoot = document.querySelector('#admin-content');
const heroRoot = document.querySelector('#admin-hero');
const modalLayer = document.querySelector('#modal-layer');
const modalTitle = document.querySelector('#modal-title');
const modalBody = document.querySelector('#modal-body');
const toastRoot = document.querySelector('#toast-root');
const sidebar = document.querySelector('#admin-sidebar');
const overlay = document.querySelector('#admin-overlay');
const searchInput = document.querySelector('#global-search-input');
const profileName = document.querySelector('#admin-name');
const profileRole = document.querySelector('#admin-role');
const profileAvatar = document.querySelector('#admin-avatar');
const notificationsBadge = document.querySelector('#notifications-badge');

const getSession = () => getState().session;
const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date(value))
    : 'N/A';
const statusClass = (value = '') => `status-${String(value).toLowerCase().replace(/\s+/g, '-')}`;
const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastRoot.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3600);
};

const destroyCharts = () => {
  Object.values(state.charts).forEach((chart) => chart?.destroy?.());
  state.charts = {};
};

const setTheme = (theme) => {
  document.body.classList.toggle('light-theme', theme === 'light');
  localStorage.setItem('electromart_admin_theme', theme);
};

const toggleSidebar = (open) => {
  sidebar.classList.toggle('open', open);
  overlay.classList.toggle('visible', open);
};

const setHero = () => {
  const meta = sectionMeta[state.activeSection];
  const metrics = state.overview?.metrics;
  const quickCards = [
    {
      icon: 'ri-money-rupee-circle-line',
      label: 'Revenue',
      value: metrics ? formatCurrency(metrics.totalRevenue) : '...'
    },
    {
      icon: 'ri-shopping-cart-line',
      label: 'Orders',
      value: metrics ? String(metrics.totalOrders) : '...'
    },
    {
      icon: 'ri-alert-line',
      label: 'Pending',
      value: metrics ? String(metrics.pendingDeliveries) : '...'
    }
  ];

  heroRoot.innerHTML = `
    <div class="hero-copy">
      <span class="pill"><i class="${meta.icon}"></i>${meta.title}</span>
      <h1>${meta.title}</h1>
      <p>${meta.copy}</p>
      <div class="card-actions">
        <a class="btn btn-primary" href="/"><i class="ri-store-2-line"></i>View Storefront</a>
        <button class="btn btn-secondary" type="button" data-refresh-overview><i class="ri-refresh-line"></i>Refresh Data</button>
      </div>
    </div>
    <div class="hero-stats">
      ${quickCards
        .map(
          (card) => `
            <article class="stat-card">
              <div class="stat-icon"><i class="${card.icon}"></i></div>
              <div class="stat-copy">
                <span>${card.label}</span>
                <strong>${card.value}</strong>
              </div>
            </article>
          `
        )
        .join('')}
    </div>
  `;

  searchInput.placeholder = meta.searchable
    ? `Search in ${meta.title.toLowerCase()}...`
    : 'Search products, orders, users...';
  searchInput.value = state.filters[state.activeSection]?.search || '';
};

const renderSkeleton = (count = 4) => {
  contentRoot.innerHTML = `<div class="metric-grid">${Array.from({ length: count }, () => '<div class="skeleton"></div>').join('')}</div>`;
};

const renderEmpty = (icon, title, copy, actionMarkup = '') => `
  <div class="empty-state">
    <i class="${icon}"></i>
    <h3>${title}</h3>
    <p class="empty-copy">${copy}</p>
    ${actionMarkup}
  </div>
`;

const renderStatus = (value) =>
  `<span class="status-pill ${statusClass(value)}">${escapeHtml(value)}</span>`;

const renderPagination = (payload, filterKey) => `
  <div class="table-pagination">
    <span class="table-subtle">Page ${payload.page} of ${payload.pages} | ${payload.total} total</span>
    <div class="card-actions">
      <button class="btn btn-secondary" type="button" data-page-change="${filterKey}" data-page="${payload.page - 1}" ${payload.page <= 1 ? 'disabled' : ''}>Previous</button>
      <button class="btn btn-secondary" type="button" data-page-change="${filterKey}" data-page="${payload.page + 1}" ${payload.page >= payload.pages ? 'disabled' : ''}>Next</button>
    </div>
  </div>
`;

const updateProfileBlock = () => {
  const user = state.session?.user;
  profileName.textContent = user?.full_name || 'Admin';
  profileRole.textContent = titleCase(user?.role || 'admin');
  profileAvatar.textContent = (user?.full_name || user?.email || 'A').trim().charAt(0).toUpperCase();
};

const updateNotificationCount = () => {
  const pending = state.overview?.metrics?.pendingDeliveries || 0;
  const lowStock = state.inventory?.overview?.lowStock || state.overview?.spotlight?.lowStock?.length || 0;
  notificationsBadge.textContent = String(pending + lowStock);
};

const validateAdminSession = async () => {
  const session = getSession();
  if (!session?.access_token) {
    window.location.href = '/pages/login.html?redirect=/pages/admin.html';
    return false;
  }

  try {
    const response = await api.getSession(session);
    const nextSession = {
      ...session,
      user: response.profile
    };
    setSession(nextSession);
    state.session = nextSession;
    updateProfileBlock();
    if (nextSession.user.role !== 'admin') {
      contentRoot.innerHTML = renderEmpty(
        'ri-lock-line',
        'Access denied',
        'This dashboard is available only to administrator accounts.',
        '<a class="btn btn-primary" href="/pages/login.html">Go to login</a>'
      );
      heroRoot.innerHTML = '';
      return false;
    }
    return true;
  } catch (_error) {
    clearSession();
    window.location.href = '/pages/login.html?redirect=/pages/admin.html';
    return false;
  }
};

const ensureOverview = async (force = false) => {
  if (state.overview && !force) return state.overview;
  const response = await api.getAdminOverview(state.session);
  state.overview = response.overview;
  updateNotificationCount();
  return state.overview;
};

const ensureProducts = async (force = false) => {
  if (state.products && !force) return state.products;
  state.products = await api.getAdminProducts(state.filters.products, state.session);
  return state.products;
};

const ensureOrders = async (force = false) => {
  if (state.orders && !force) return state.orders;
  state.orders = await api.getAdminOrders(state.filters.orders, state.session);
  return state.orders;
};

const ensureUsers = async (force = false) => {
  if (state.users && !force) return state.users;
  state.users = await api.getAdminUsers(state.filters.users, state.session);
  return state.users;
};

const ensureReviews = async (force = false) => {
  if (state.reviews && !force) return state.reviews;
  state.reviews = await api.getAdminReviews(state.filters.reviews, state.session);
  return state.reviews;
};

const ensureCoupons = async (force = false) => {
  if (state.coupons && !force) return state.coupons;
  state.coupons = await api.getCoupons(state.session);
  return state.coupons;
};

const ensureInventory = async (force = false) => {
  if (state.inventory && !force) return state.inventory;
  state.inventory = await api.getAdminInventory(state.session);
  updateNotificationCount();
  return state.inventory;
};

const ensureSettings = async (force = false) => {
  if (state.settings && !force) return state.settings;
  const response = await api.getAdminSettings(state.session);
  state.settings = response.settings;
  return state.settings;
};

const renderDashboard = () => {
  const overview = state.overview;
  if (!overview) {
    return renderEmpty('ri-loader-2-line', 'Loading dashboard', 'We are gathering your latest admin metrics.');
  }

  return `
    <div class="metric-grid">
      ${[
        ['Total Revenue', overview.metrics.totalRevenue, formatCurrency(overview.metrics.totalRevenue), 'ri-money-rupee-circle-line', 'currency'],
        ['Total Orders', overview.metrics.totalOrders, overview.metrics.totalOrders, 'ri-file-chart-line', 'number'],
        ['Total Users', overview.metrics.totalUsers, overview.metrics.totalUsers, 'ri-group-line', 'number'],
        ['Total Products', overview.metrics.totalProducts, overview.metrics.totalProducts, 'ri-shopping-basket-line', 'number'],
        ['Pending Deliveries', overview.metrics.pendingDeliveries, overview.metrics.pendingDeliveries, 'ri-truck-line', 'number'],
        ['Out Of Stock', overview.metrics.outOfStockProducts, overview.metrics.outOfStockProducts, 'ri-error-warning-line', 'number']
      ]
        .map(
          ([label, rawValue, displayValue, icon, counterType]) => `
            <article class="metric-card">
              <span class="pill"><i class="${icon}"></i>${label}</span>
              <strong data-counter="${rawValue}" data-counter-type="${counterType}">${escapeHtml(String(displayValue))}</strong>
              <span>${label}</span>
            </article>
          `
        )
        .join('')}
    </div>

    <div class="charts-grid">
      <article class="section-card chart-card">
        <div class="section-heading">
          <h2>Revenue Trend</h2>
          <p>Daily gross revenue over the last week.</p>
        </div>
        <canvas id="revenue-chart"></canvas>
      </article>
      <article class="section-card chart-card">
        <div class="section-heading">
          <h2>Weekly Orders</h2>
          <p>Order momentum at a glance.</p>
        </div>
        <canvas id="orders-chart"></canvas>
      </article>
    </div>

    <div class="split-layout">
      <article class="section-card">
        <div class="section-toolbar">
          <div class="section-heading">
            <h2>Top Selling Products</h2>
            <p>Highest moving products based on recent order volume.</p>
          </div>
        </div>
        ${
          overview.topProducts.length
            ? `
                <div class="summary-list">
                  ${overview.topProducts
                    .map(
                      (product) => `
                        <div class="summary-item">
                          <strong>${escapeHtml(product.name)}</strong>
                          <span class="table-subtle">${titleCase(product.category)} | ${product.units} units | ${formatCurrency(product.revenue)}</span>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              `
            : renderEmpty('ri-shopping-bag-line', 'No sales yet', 'Top products will appear here once orders start flowing.')
        }
      </article>

      <article class="section-card">
        <div class="section-heading">
          <h2>Category Analytics</h2>
          <p>Contribution by category based on product mix and revenue.</p>
        </div>
        <canvas id="category-chart"></canvas>
      </article>
    </div>

    <article class="table-shell">
      <div class="section-toolbar">
        <div class="section-heading">
          <h2>Recent Orders</h2>
          <p>Fresh incoming orders with quick access to customer context.</p>
        </div>
      </div>
      ${
        overview.recentOrders.length
          ? `
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${overview.recentOrders
                    .map(
                      (order) => `
                        <tr>
                          <td><strong>${escapeHtml(order.order_number || order.id)}</strong><div class="table-subtle">${escapeHtml(order.id)}</div></td>
                          <td>${escapeHtml(order.customer?.name || 'Guest Customer')}<div class="table-subtle">${escapeHtml(order.customer?.email || '')}</div></td>
                          <td>${renderStatus(order.delivery_status)}</td>
                          <td>${formatCurrency(order.total_amount)}</td>
                          <td>${formatDate(order.created_at)}</td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
            `
          : renderEmpty('ri-file-list-line', 'No orders yet', 'Recent orders will appear here after checkout activity starts.')
      }
    </article>
  `;
};

const renderProducts = () => {
  const payload = state.products;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading products', 'Preparing catalog controls.');
  }

  return `
    <div class="toolbar-row">
      <div class="toolbar-stack">
        <div class="inline-field">
          <i class="ri-filter-3-line"></i>
          <select data-filter-section="products" data-filter-key="category">
            <option value="all">All categories</option>
            ${payload.categories.map((category) => `<option value="${escapeHtml(category)}" ${state.filters.products.category === category ? 'selected' : ''}>${titleCase(category)}</option>`).join('')}
          </select>
        </div>
        <div class="inline-field">
          <i class="ri-equalizer-line"></i>
          <select data-filter-section="products" data-filter-key="status">
            ${['all', 'active', 'low-stock', 'out-of-stock'].map((status) => `<option value="${status}" ${state.filters.products.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
          </select>
        </div>
        <div class="inline-field">
          <i class="ri-sort-desc"></i>
          <select data-filter-section="products" data-filter-key="sort">
            ${[
              ['latest', 'Latest'],
              ['price-asc', 'Price Low To High'],
              ['price-desc', 'Price High To Low'],
              ['rating', 'Highest Rated'],
              ['stock-asc', 'Low Stock First'],
              ['stock-desc', 'High Stock First']
            ]
              .map(([value, label]) => `<option value="${value}" ${state.filters.products.sort === value ? 'selected' : ''}>${label}</option>`)
              .join('')}
          </select>
        </div>
      </div>
      <div class="toolbar-actions">
        <button class="btn btn-secondary" type="button" data-bulk-delete ${state.selectedProducts.size ? '' : 'disabled'}><i class="ri-delete-bin-6-line"></i>Bulk Delete</button>
        <button class="btn btn-primary" type="button" data-open-product-modal><i class="ri-add-line"></i>Add Product</button>
      </div>
    </div>

    <article class="table-shell">
      ${
        payload.items.length
          ? `
              <table class="data-table">
                <thead>
                  <tr>
                    <th><input type="checkbox" data-select-all-products ${payload.items.length && payload.items.every((item) => state.selectedProducts.has(item.id)) ? 'checked' : ''} /></th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${payload.items
                    .map(
                      (product) => `
                        <tr>
                          <td><input type="checkbox" data-product-select="${product.id}" ${state.selectedProducts.has(product.id) ? 'checked' : ''} /></td>
                          <td>
                            <div class="table-media">
                              <img class="table-thumb" src="${buildProductArt(product)}" alt="${escapeHtml(product.name)}" />
                              <div>
                                <strong>${escapeHtml(product.name)}</strong>
                                <div class="table-subtle">${escapeHtml(product.brand)} | ${escapeHtml(product.badge || 'Featured')}</div>
                              </div>
                            </div>
                          </td>
                          <td>${titleCase(product.category)}</td>
                          <td><strong>${formatCurrency(product.price)}</strong><div class="table-subtle">${formatCurrency(product.oldPrice || product.price)}</div></td>
                          <td>${product.stock}</td>
                          <td>${Number(product.rating || 0).toFixed(1)}</td>
                          <td>${renderStatus(product.status)}</td>
                          <td>
                            <div class="table-actions">
                              <button class="btn btn-secondary" type="button" data-edit-product="${product.id}">Edit</button>
                              <button class="btn btn-ghost" type="button" data-view-product="${product.slug}">View</button>
                              <button class="btn btn-danger" type="button" data-delete-product="${product.id}">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
              ${renderPagination(payload, 'products')}
            `
          : renderEmpty('ri-shopping-bag-line', 'No products match these filters', 'Try another search term or add a fresh product to the catalog.', '<button class="btn btn-primary" type="button" data-open-product-modal>Add Product</button>')
      }
    </article>
  `;
};

const renderOrders = () => {
  const payload = state.orders;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading orders', 'Preparing the order command center.');
  }

  return `
    <div class="toolbar-row">
      <div class="toolbar-stack">
        <div class="inline-field">
          <i class="ri-truck-line"></i>
          <select data-filter-section="orders" data-filter-key="status">
            ${['all', ...payload.statuses].map((status) => `<option value="${String(status).toLowerCase()}" ${String(state.filters.orders.status).toLowerCase() === String(status).toLowerCase() ? 'selected' : ''}>${titleCase(String(status))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="toolbar-actions">
        <button class="btn btn-secondary" type="button" data-export-orders><i class="ri-download-2-line"></i>Export CSV</button>
      </div>
    </div>
    <article class="table-shell">
      ${
        payload.items.length
          ? `
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Payment</th>
                    <th>Delivery</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${payload.items
                    .map(
                      (order) => `
                        <tr>
                          <td><strong>${escapeHtml(order.order_number || order.id)}</strong><div class="table-subtle">${escapeHtml(order.id)}</div></td>
                          <td>${escapeHtml(order.customer?.name || 'Guest Customer')}<div class="table-subtle">${escapeHtml(order.customer?.email || '')}</div></td>
                          <td>${renderStatus(order.payment_status)}</td>
                          <td>${renderStatus(order.delivery_status)}</td>
                          <td>${formatDate(order.created_at)}</td>
                          <td>${formatCurrency(order.total_amount)}</td>
                          <td>
                            <div class="table-actions">
                              <button class="btn btn-secondary" type="button" data-view-order="${order.id}">Details</button>
                              <button class="btn btn-ghost" type="button" data-order-action="${order.id}" data-next-status="Approved">Approve</button>
                              <button class="btn btn-ghost" type="button" data-order-action="${order.id}" data-next-status="Shipped">Ship</button>
                              <button class="btn btn-ghost" type="button" data-order-action="${order.id}" data-next-status="Delivered">Deliver</button>
                              <button class="btn btn-danger" type="button" data-order-action="${order.id}" data-next-status="Cancelled">Cancel</button>
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
              ${renderPagination(payload, 'orders')}
            `
          : renderEmpty('ri-file-list-line', 'No orders found', 'Try a different status or wait for new storefront checkouts.')
      }
    </article>
  `;
};

const renderUsers = () => {
  const payload = state.users;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading users', 'Building customer management controls.');
  }

  return `
    <article class="table-shell">
      ${
        payload.items.length
          ? `
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Joined</th>
                    <th>Orders</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${payload.items
                    .map(
                      (user) => `
                        <tr>
                          <td><strong>${escapeHtml(user.full_name || 'Customer')}</strong></td>
                          <td>${escapeHtml(user.email)}</td>
                          <td>${formatDate(user.created_at)}</td>
                          <td>${user.ordersCount || 0}</td>
                          <td>
                            <select data-user-role="${user.id}">
                              ${['customer', 'admin'].map((role) => `<option value="${role}" ${user.role === role ? 'selected' : ''}>${titleCase(role)}</option>`).join('')}
                            </select>
                          </td>
                          <td>
                            <select data-user-status="${user.id}">
                              ${['active', 'blocked'].map((status) => `<option value="${status}" ${user.status === status ? 'selected' : ''}>${titleCase(status)}</option>`).join('')}
                            </select>
                          </td>
                          <td>
                            <div class="table-actions">
                              <button class="btn btn-secondary" type="button" data-view-user="${user.id}">View</button>
                              <button class="btn btn-danger" type="button" data-delete-user="${user.id}">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
              ${renderPagination(payload, 'users')}
            `
          : renderEmpty('ri-user-search-line', 'No users found', 'Try another search term or wait for new signups.')
      }
    </article>
  `;
};

const renderAnalytics = () => {
  const overview = state.overview;
  if (!overview) {
    return renderEmpty('ri-loader-2-line', 'Loading analytics', 'Preparing charts and trend breakdowns.');
  }

  const bestCategory = overview.charts.categories[0];
  return `
    <div class="split-layout">
      <article class="section-card chart-card">
        <div class="section-heading">
          <h2>Revenue Chart</h2>
          <p>Daily revenue trend for the last 7 days.</p>
        </div>
        <canvas id="analytics-revenue-chart"></canvas>
      </article>
      <article class="section-card chart-card">
        <div class="section-heading">
          <h2>Category Contribution</h2>
          <p>Revenue mix by category.</p>
        </div>
        <canvas id="analytics-category-chart"></canvas>
      </article>
    </div>
    <div class="metric-grid">
      <article class="metric-card">
        <span class="pill"><i class="ri-bar-chart-grouped-line"></i>Top Category</span>
        <strong>${bestCategory ? titleCase(bestCategory.category) : 'N/A'}</strong>
        <span>${bestCategory ? `${bestCategory.products} products live` : 'Awaiting category data'}</span>
      </article>
      <article class="metric-card">
        <span class="pill"><i class="ri-shopping-cart-2-line"></i>Conversion Focus</span>
        <strong>${overview.metrics.totalOrders}</strong>
        <span>Orders converted across the tracked store flow.</span>
      </article>
      <article class="metric-card">
        <span class="pill"><i class="ri-user-star-line"></i>User Growth</span>
        <strong>${overview.metrics.totalUsers}</strong>
        <span>Registered accounts available in the store ecosystem.</span>
      </article>
      <article class="metric-card">
        <span class="pill"><i class="ri-vip-crown-2-line"></i>Best Sellers</span>
        <strong>${overview.topProducts.length}</strong>
        <span>Products currently driving the strongest movement.</span>
      </article>
      <article class="metric-card">
        <span class="pill"><i class="ri-refresh-line"></i>Store Health</span>
        <strong>${overview.metrics.outOfStockProducts}</strong>
        <span>Out-of-stock blockers requiring replenishment.</span>
      </article>
      <article class="metric-card">
        <span class="pill"><i class="ri-price-tag-3-line"></i>Promotions</span>
        <strong>${state.coupons?.items?.length || 0}</strong>
        <span>Active or saved coupon entries in the system.</span>
      </article>
    </div>
  `;
};

const renderReviews = () => {
  const payload = state.reviews;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading reviews', 'Getting moderation data ready.');
  }

  return `
    <article class="table-shell">
      ${
        payload.items.length
          ? `
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Reviewer</th>
                    <th>Comment</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${payload.items
                    .map(
                      (review) => `
                        <tr>
                          <td><strong>${escapeHtml(review.product_name)}</strong></td>
                          <td>${escapeHtml(review.author)}<div class="table-subtle">${formatDate(review.created_at)}</div></td>
                          <td>${escapeHtml(review.comment)}</td>
                          <td>${Number(review.rating || 0).toFixed(1)}</td>
                          <td>${renderStatus(review.status)}</td>
                          <td>
                            <div class="table-actions">
                              <button class="btn btn-secondary" type="button" data-review-action="approved" data-product-id="${review.product_id}" data-review-id="${review.id}">Approve</button>
                              <button class="btn btn-ghost" type="button" data-review-action="hidden" data-product-id="${review.product_id}" data-review-id="${review.id}">Hide</button>
                              <button class="btn btn-ghost" type="button" data-review-action="spam" data-product-id="${review.product_id}" data-review-id="${review.id}">Spam</button>
                              <button class="btn btn-danger" type="button" data-review-action="delete" data-product-id="${review.product_id}" data-review-id="${review.id}">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
              ${renderPagination(payload, 'reviews')}
            `
          : renderEmpty('ri-chat-review-line', 'No reviews found', 'Reviews will show up here as catalog items gather feedback.')
      }
    </article>
  `;
};

const renderCoupons = () => {
  const payload = state.coupons;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading coupons', 'Setting up your promotions workspace.');
  }

  return `
    <div class="toolbar-row">
      <div class="section-heading">
        <h2>Coupon Codes</h2>
        <p>Create new offers and keep expiry dates visible for the team.</p>
      </div>
      <div class="toolbar-actions">
        <button class="btn btn-primary" type="button" data-open-coupon-modal><i class="ri-add-line"></i>Create Coupon</button>
      </div>
    </div>
    <div class="summary-list">
      ${
        payload.items.length
          ? payload.items
              .map(
                (coupon) => `
                  <article class="summary-item">
                    <div class="coupon-list">
                      <div>
                        <strong>${escapeHtml(coupon.code)}</strong>
                        <div class="table-subtle">${coupon.discount_percent}% off | Expires ${formatDate(coupon.expires_at)}</div>
                      </div>
                      <div class="card-actions">
                        ${renderStatus(coupon.active ? 'active' : 'inactive')}
                        <button class="btn btn-secondary" type="button" data-edit-coupon="${coupon.id}">Edit</button>
                        <button class="btn btn-danger" type="button" data-delete-coupon="${coupon.id}">Delete</button>
                      </div>
                    </div>
                  </article>
                `
              )
              .join('')
          : renderEmpty('ri-coupon-3-line', 'No coupons yet', 'Start with a welcome offer or festival promotion.', '<button class="btn btn-primary" type="button" data-open-coupon-modal>Create Coupon</button>')
      }
    </div>
  `;
};

const renderInventory = () => {
  const payload = state.inventory;
  if (!payload) {
    return renderEmpty('ri-loader-2-line', 'Loading inventory', 'Checking SKU stock levels.');
  }

  return `
    <div class="metric-grid">
      <article class="metric-card"><span class="pill"><i class="ri-apps-2-line"></i>Total SKUs</span><strong>${payload.overview.totalSkus}</strong><span>Live sellable product entries.</span></article>
      <article class="metric-card"><span class="pill"><i class="ri-alarm-warning-line"></i>Low Stock</span><strong>${payload.overview.lowStock}</strong><span>Products below the low-stock threshold.</span></article>
      <article class="metric-card"><span class="pill"><i class="ri-close-circle-line"></i>Out Of Stock</span><strong>${payload.overview.outOfStock}</strong><span>Products requiring replenishment.</span></article>
      <article class="metric-card"><span class="pill"><i class="ri-safe-2-line"></i>Stock Value</span><strong>${formatCurrency(payload.overview.stockValue)}</strong><span>Estimated stock value based on current prices.</span></article>
      <article class="metric-card"><span class="pill"><i class="ri-flashlight-line"></i>Fast Movers</span><strong>${state.overview?.topProducts?.length || 0}</strong><span>Top products currently moving fastest.</span></article>
      <article class="metric-card"><span class="pill"><i class="ri-bar-chart-box-line"></i>Healthy Catalog</span><strong>${payload.items.filter((item) => item.status === 'active').length}</strong><span>Products with strong stock coverage.</span></article>
    </div>

    <article class="table-shell">
      <table class="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Stock</th>
            <th>Inventory Health</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${payload.items
            .map((product) => `
              <tr>
                <td><strong>${escapeHtml(product.name)}</strong><div class="table-subtle">${titleCase(product.category)}</div></td>
                <td>${product.stock}</td>
                <td>
                  <div class="inventory-bar"><div class="inventory-fill" style="width:${Math.min(100, Math.max(8, product.stock * 2))}%"></div></div>
                </td>
                <td>${renderStatus(product.status)}</td>
              </tr>
            `)
            .join('')}
        </tbody>
      </table>
    </article>
  `;
};

const renderSettings = () => {
  const settings = state.settings;
  if (!settings) {
    return renderEmpty('ri-loader-2-line', 'Loading settings', 'Preparing website configuration fields.');
  }

  return `
    <form id="settings-form" class="summary-list">
      <div class="settings-grid">
        <article class="section-card">
          <div class="section-heading">
            <h2>Website Settings</h2>
            <p class="settings-description">Control storefront identity and support contacts.</p>
          </div>
          <div class="form-grid">
            <label class="field"><span>Site Name</span><input name="siteName" value="${escapeHtml(settings.siteName || '')}" required /></label>
            <label class="field"><span>Support Email</span><input type="email" name="supportEmail" value="${escapeHtml(settings.supportEmail || '')}" required /></label>
            <label class="field"><span>Support Phone</span><input name="supportPhone" value="${escapeHtml(settings.supportPhone || '')}" required /></label>
            <label class="field"><span>Banner Text</span><input name="bannerText" value="${escapeHtml(settings.bannerText || '')}" /></label>
            <label class="field"><span>Primary Color</span><input name="primaryColor" value="${escapeHtml(settings.primaryColor || '')}" /></label>
            <label class="field"><span>Accent Color</span><input name="accentColor" value="${escapeHtml(settings.accentColor || '')}" /></label>
          </div>
        </article>
        <article class="section-card">
          <div class="section-heading">
            <h2>Footer And Social Links</h2>
            <p class="settings-description">Keep visible public links consistent across the storefront.</p>
          </div>
          <div class="form-grid">
            <label class="field"><span>Footer Tagline</span><input name="footerTagline" value="${escapeHtml(settings.footerTagline || '')}" /></label>
            <label class="field"><span>Instagram</span><input name="instagram" value="${escapeHtml(settings.instagram || '')}" /></label>
            <label class="field"><span>X / Twitter</span><input name="twitter" value="${escapeHtml(settings.twitter || '')}" /></label>
            <label class="field"><span>LinkedIn</span><input name="linkedin" value="${escapeHtml(settings.linkedin || '')}" /></label>
            <label class="field"><span>YouTube</span><input name="youtube" value="${escapeHtml(settings.youtube || '')}" /></label>
          </div>
        </article>
      </div>
      <div class="card-actions">
        <button class="btn btn-primary" type="submit"><i class="ri-save-line"></i>Save Settings</button>
      </div>
    </form>
  `;
};

const renderContent = async () => {
  destroyCharts();
  switch (state.activeSection) {
    case 'dashboard':
      contentRoot.innerHTML = renderDashboard();
      renderChartsForDashboard();
      animateCounters();
      break;
    case 'products':
      contentRoot.innerHTML = renderProducts();
      break;
    case 'orders':
      contentRoot.innerHTML = renderOrders();
      break;
    case 'users':
      contentRoot.innerHTML = renderUsers();
      break;
    case 'analytics':
      contentRoot.innerHTML = renderAnalytics();
      renderChartsForAnalytics();
      break;
    case 'reviews':
      contentRoot.innerHTML = renderReviews();
      break;
    case 'coupons':
      contentRoot.innerHTML = renderCoupons();
      break;
    case 'inventory':
      contentRoot.innerHTML = renderInventory();
      break;
    case 'settings':
      contentRoot.innerHTML = renderSettings();
      break;
    default:
      contentRoot.innerHTML = renderDashboard();
      renderChartsForDashboard();
      animateCounters();
      break;
  }
};

const renderChartsForDashboard = () => {
  if (!window.Chart || !state.overview) return;
  const revenueCanvas = document.querySelector('#revenue-chart');
  const ordersCanvas = document.querySelector('#orders-chart');
  const categoryCanvas = document.querySelector('#category-chart');
  if (!revenueCanvas || !ordersCanvas || !categoryCanvas) return;

  const common = {
    borderColor: '#4cc9f0',
    backgroundColor: 'rgba(76, 201, 240, 0.18)',
    tension: 0.35,
    fill: true
  };

  state.charts.revenue = new window.Chart(revenueCanvas, {
    type: 'line',
    data: {
      labels: state.overview.charts.revenue.map((item) => item.label),
      datasets: [{ ...common, label: 'Revenue', data: state.overview.charts.revenue.map((item) => item.value) }]
    }
  });

  state.charts.orders = new window.Chart(ordersCanvas, {
    type: 'bar',
    data: {
      labels: state.overview.charts.orders.map((item) => item.label),
      datasets: [
        {
          label: 'Orders',
          data: state.overview.charts.orders.map((item) => item.value),
          backgroundColor: 'rgba(52, 211, 153, 0.4)',
          borderRadius: 10
        }
      ]
    }
  });

  state.charts.categories = new window.Chart(categoryCanvas, {
    type: 'doughnut',
    data: {
      labels: state.overview.charts.categories.map((item) => titleCase(item.category)),
      datasets: [
        {
          data: state.overview.charts.categories.map((item) => item.revenue || item.products),
          backgroundColor: ['#4cc9f0', '#34d399', '#fbbf24', '#818cf8', '#fb7185', '#f97316']
        }
      ]
    }
  });
};

const renderChartsForAnalytics = () => {
  if (!window.Chart || !state.overview) return;
  const revenueCanvas = document.querySelector('#analytics-revenue-chart');
  const categoryCanvas = document.querySelector('#analytics-category-chart');
  if (!revenueCanvas || !categoryCanvas) return;

  state.charts.analyticsRevenue = new window.Chart(revenueCanvas, {
    type: 'line',
    data: {
      labels: state.overview.charts.revenue.map((item) => item.label),
      datasets: [
        {
          label: 'Revenue',
          data: state.overview.charts.revenue.map((item) => item.value),
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.16)',
          fill: true,
          tension: 0.35
        }
      ]
    }
  });

  state.charts.analyticsCategories = new window.Chart(categoryCanvas, {
    type: 'bar',
    data: {
      labels: state.overview.charts.categories.map((item) => titleCase(item.category)),
      datasets: [
        {
          label: 'Revenue',
          data: state.overview.charts.categories.map((item) => item.revenue || 0),
          backgroundColor: ['#4cc9f0', '#34d399', '#fbbf24', '#818cf8', '#fb7185', '#f97316'],
          borderRadius: 12
        }
      ]
    }
  });
};

const animateCounters = () => {
  document.querySelectorAll('[data-counter]').forEach((node) => {
    const end = Number(node.dataset.counter || 0);
    if (!Number.isFinite(end) || end <= 0) return;
    const type = node.dataset.counterType || 'number';
    const duration = 700;
    const started = performance.now();
    const step = (time) => {
      const progress = Math.min(1, (time - started) / duration);
      const value = Math.round(end * progress);
      node.textContent = type === 'currency' ? formatCurrency(value) : String(value);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        node.textContent = type === 'currency' ? formatCurrency(end) : String(end);
      }
    };
    requestAnimationFrame(step);
  });
};

const openModal = (title, body) => {
  modalTitle.textContent = title;
  modalBody.innerHTML = body;
  modalLayer.classList.remove('hidden');
};

const closeModal = () => modalLayer.classList.add('hidden');

const openNotificationsModal = () => {
  const lowStock = state.overview?.spotlight?.lowStock || [];
  openModal(
    'Admin Notifications',
    `
      <div class="summary-list">
        <article class="summary-item">
          <strong>Pending Deliveries</strong>
          <div class="table-subtle">${state.overview?.metrics?.pendingDeliveries || 0} orders still need operational movement.</div>
        </article>
        <article class="summary-item">
          <strong>Low Stock Alerts</strong>
          <div class="table-subtle">${lowStock.length} products are approaching stockout.</div>
        </article>
        ${lowStock
          .slice(0, 5)
          .map(
            (product) => `
              <article class="summary-item">
                <strong>${escapeHtml(product.name)}</strong>
                <div class="table-subtle">${product.stock} units remaining | ${titleCase(product.category)}</div>
              </article>
            `
          )
          .join('')}
      </div>
    `
  );
};

const openProductModal = async (productId = null) => {
  const product =
    productId &&
    (state.products?.items?.find((item) => item.id === productId) ||
      (await api.getProduct(productId).then((response) => response.product).catch(() => null)));
  const specs = product?.specifications
    ? Object.entries(product.specifications)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n')
    : '';
  const images = product?.visual?.images?.join('\n') || '';
  const palette = product?.visual?.palette?.join(', ') || '#0f172a, #2563eb, #14b8a6';
  openModal(
    product ? 'Edit Product' : 'Add Product',
    `
      <form id="product-form" data-product-id="${product?.id || ''}" class="summary-list">
        <div class="form-grid">
          <label class="field"><span>Product Title</span><input name="name" value="${escapeHtml(product?.name || '')}" required /></label>
          <label class="field"><span>Brand</span><input name="brand" value="${escapeHtml(product?.brand || '')}" required /></label>
          <label class="field"><span>Category</span><input name="category" value="${escapeHtml(product?.category || '')}" required /></label>
          <label class="field"><span>Badge</span><input name="badge" value="${escapeHtml(product?.badge || '')}" /></label>
          <label class="field"><span>Price</span><input type="number" name="price" value="${product?.price || ''}" required /></label>
          <label class="field"><span>Old Price</span><input type="number" name="oldPrice" value="${product?.oldPrice || ''}" /></label>
          <label class="field"><span>Rating</span><input type="number" step="0.1" name="rating" value="${product?.rating || 4.6}" /></label>
          <label class="field"><span>Stock</span><input type="number" name="stock" value="${product?.stock || 0}" required /></label>
          <label class="field"><span>Tags</span><input name="tags" value="${escapeHtml((product?.tags || []).join(', '))}" /></label>
          <label class="field"><span>Delivery Copy</span><input name="delivery" value="${escapeHtml(product?.delivery || 'Free delivery in 2 days')}" /></label>
          <label class="field"><span>Palette</span><input name="palette" value="${escapeHtml(palette)}" /></label>
          <label class="field"><span>Accent Color</span><input name="accent" value="${escapeHtml(product?.visual?.accent || '#f8fafc')}" /></label>
        </div>
        <label class="field"><span>Short Description</span><textarea name="shortDescription">${escapeHtml(product?.shortDescription || '')}</textarea></label>
        <label class="field"><span>Description</span><textarea name="description">${escapeHtml(product?.description || '')}</textarea></label>
        <label class="field"><span>Specifications (one per line as key: value)</span><textarea name="specifications">${escapeHtml(specs)}</textarea></label>
        <label class="field"><span>Image URLs (one per line)</span><textarea name="imageUrls">${escapeHtml(images)}</textarea></label>
        <label class="field"><span>Upload Images</span><input type="file" name="imageFiles" accept="image/*" multiple /></label>
        <div class="checkbox-grid">
          ${[
            ['featured', 'Featured'],
            ['trending', 'Trending'],
            ['flashSale', 'Flash Sale'],
            ['bestSeller', 'Best Seller'],
            ['deal', 'Deal']
          ]
            .map(
              ([name, label]) => `
                <label class="toggle-pill">
                  <input type="checkbox" name="${name}" ${product?.[name] ? 'checked' : ''} />
                  <span>${label}</span>
                </label>
              `
            )
            .join('')}
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit"><i class="ri-save-line"></i>${product ? 'Save Product' : 'Create Product'}</button>
          <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
        </div>
      </form>
    `
  );
};

const openOrderModal = (orderId) => {
  const order = state.orders?.items?.find((item) => item.id === orderId);
  if (!order) return;
  openModal(
    `Order ${order.order_number || order.id}`,
    `
      <div class="details-grid">
        <article class="section-card">
          <strong>Customer</strong>
          <div class="table-subtle">${escapeHtml(order.customer?.name || 'Guest Customer')} | ${escapeHtml(order.customer?.email || '')}</div>
          <div class="table-subtle">${escapeHtml(order.shipping_address?.address || 'No address on file')}</div>
        </article>
        <article class="section-card">
          <strong>Payment</strong>
          <div>${renderStatus(order.payment_status)}</div>
          <div class="table-subtle">${escapeHtml(order.payment_method || 'Online Payment')}</div>
        </article>
        <article class="section-card">
          <strong>Delivery Status</strong>
          <div>${renderStatus(order.delivery_status)}</div>
          <div class="table-subtle">${formatDate(order.created_at)}</div>
        </article>
      </div>
      <article class="table-shell">
        <table class="data-table">
          <thead>
            <tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr>
          </thead>
          <tbody>
            ${(order.items || [])
              .map(
                (item) => `
                  <tr>
                    <td>${escapeHtml(item.name)}</td>
                    <td>${item.quantity}</td>
                    <td>${formatCurrency(item.price)}</td>
                    <td>${formatCurrency(item.total)}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </article>
      <div class="modal-actions">
        <button class="btn btn-secondary" type="button" data-print-order="${order.id}"><i class="ri-printer-line"></i>Invoice</button>
        <button class="btn btn-primary" type="button" data-order-action="${order.id}" data-next-status="Delivered"><i class="ri-check-line"></i>Mark Delivered</button>
      </div>
    `
  );
};

const openUserModal = (userId) => {
  const user = state.users?.items?.find((item) => item.id === userId);
  if (!user) return;
  openModal(
    'User Profile',
    `
      <div class="summary-list">
        <article class="summary-item"><strong>${escapeHtml(user.full_name || 'Customer')}</strong><div class="table-subtle">${escapeHtml(user.email)}</div></article>
        <article class="summary-item"><strong>Role</strong><div class="table-subtle">${titleCase(user.role)}</div></article>
        <article class="summary-item"><strong>Status</strong><div class="table-subtle">${titleCase(user.status)}</div></article>
        <article class="summary-item"><strong>Orders</strong><div class="table-subtle">${user.ordersCount || 0} synced orders</div></article>
        <article class="summary-item"><strong>Joined</strong><div class="table-subtle">${formatDate(user.created_at)}</div></article>
      </div>
    `
  );
};

const openCouponModal = (couponId = null) => {
  const coupon = state.coupons?.items?.find((item) => item.id === couponId);
  openModal(
    coupon ? 'Edit Coupon' : 'Create Coupon',
    `
      <form id="coupon-form" data-coupon-id="${coupon?.id || ''}" class="summary-list">
        <div class="form-grid">
          <label class="field"><span>Coupon Code</span><input name="code" value="${escapeHtml(coupon?.code || '')}" required /></label>
          <label class="field"><span>Discount Percentage</span><input type="number" name="discount_percent" value="${coupon?.discount_percent || 0}" required /></label>
          <label class="field"><span>Expiry Date</span><input type="datetime-local" name="expires_at" value="${coupon?.expires_at ? new Date(coupon.expires_at).toISOString().slice(0, 16) : ''}" /></label>
          <label class="toggle-pill"><input type="checkbox" name="active" ${coupon?.active !== false ? 'checked' : ''} /><span>Active</span></label>
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit"><i class="ri-save-line"></i>${coupon ? 'Save Coupon' : 'Create Coupon'}</button>
          <button class="btn btn-secondary" type="button" data-close-modal>Cancel</button>
        </div>
      </form>
    `
  );
};

const readProductPayload = async (form) => {
  const formData = new FormData(form);
  const existingImages = String(formData.get('imageUrls') || '')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
  const fileImages = await Promise.all([...form.querySelector('input[name="imageFiles"]').files].map(fileToDataUrl));
  const images = [...existingImages, ...fileImages];
  const specifications = String(formData.get('specifications') || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((accumulator, line) => {
      const [rawKey, ...rawValue] = line.split(':');
      if (!rawKey || !rawValue.length) return accumulator;
      accumulator[rawKey.trim()] = rawValue.join(':').trim();
      return accumulator;
    }, {});

  return {
    name: String(formData.get('name') || '').trim(),
    brand: String(formData.get('brand') || '').trim(),
    category: String(formData.get('category') || '').trim().toLowerCase(),
    badge: String(formData.get('badge') || '').trim(),
    price: Number(formData.get('price') || 0),
    oldPrice: Number(formData.get('oldPrice') || 0),
    rating: Number(formData.get('rating') || 0),
    stock: Number(formData.get('stock') || 0),
    tags: String(formData.get('tags') || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    shortDescription: String(formData.get('shortDescription') || '').trim(),
    description: String(formData.get('description') || '').trim(),
    delivery: String(formData.get('delivery') || '').trim(),
    specifications,
    visual: {
      palette: String(formData.get('palette') || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      accent: String(formData.get('accent') || '').trim() || '#f8fafc',
      images
    },
    featured: formData.get('featured') === 'on',
    trending: formData.get('trending') === 'on',
    flashSale: formData.get('flashSale') === 'on',
    bestSeller: formData.get('bestSeller') === 'on',
    deal: formData.get('deal') === 'on'
  };
};

const loadSectionData = async (force = false) => {
  switch (state.activeSection) {
    case 'dashboard':
      await Promise.all([ensureOverview(force), ensureInventory(force), ensureCoupons(force)]);
      break;
    case 'products':
      await ensureProducts(force);
      break;
    case 'orders':
      await ensureOrders(force);
      break;
    case 'users':
      await ensureUsers(force);
      break;
    case 'analytics':
      await Promise.all([ensureOverview(force), ensureCoupons(force)]);
      break;
    case 'reviews':
      await ensureReviews(force);
      break;
    case 'coupons':
      await ensureCoupons(force);
      break;
    case 'inventory':
      await ensureInventory(force);
      break;
    case 'settings':
      await ensureSettings(force);
      break;
    default:
      await ensureOverview(force);
      break;
  }
};

const refreshAllCoreData = async () => {
  state.overview = null;
  state.inventory = null;
  state.orders = null;
  state.products = null;
  state.users = null;
  state.reviews = null;
  state.coupons = null;
  state.settings = null;
  await ensureOverview(true);
  await ensureInventory(true);
  updateNotificationCount();
};

const setActiveSection = async (section, force = false) => {
  state.activeSection = sectionMeta[section] ? section : 'dashboard';
  if (window.location.hash !== `#${state.activeSection}`) {
    window.location.hash = state.activeSection;
  }
  document.querySelectorAll('[data-section]').forEach((button) => {
    button.classList.toggle('active', button.dataset.section === state.activeSection);
  });
  setHero();
  renderSkeleton(4);
  try {
    await loadSectionData(force);
    setHero();
    await renderContent();
  } catch (error) {
    contentRoot.innerHTML = renderEmpty(
      'ri-error-warning-line',
      'Unable to load this section',
      error.message,
      '<button class="btn btn-primary" type="button" data-refresh-overview>Retry</button>'
    );
  }
};

const updateClock = () => {
  const target = document.querySelector('#admin-datetime span');
  if (target) {
    target.textContent = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date());
  }
};

const downloadCsv = async () => {
  const csv = await api.exportAdminOrdersCsv(state.session);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'electromart-orders.csv';
  link.click();
  URL.revokeObjectURL(url);
};

const printOrderInvoice = (orderId) => {
  const order = state.orders?.items?.find((item) => item.id === orderId);
  if (!order) return;
  const popup = window.open('', '_blank', 'width=900,height=700');
  if (!popup) return;
  popup.document.write(`
    <html>
      <head><title>Invoice ${escapeHtml(order.order_number || order.id)}</title></head>
      <body style="font-family:Segoe UI,sans-serif;padding:32px;">
        <h1>ElectroMart Invoice</h1>
        <p><strong>Order:</strong> ${escapeHtml(order.order_number || order.id)}</p>
        <p><strong>Customer:</strong> ${escapeHtml(order.customer?.name || 'Guest Customer')}</p>
        <p><strong>Total:</strong> ${formatCurrency(order.total_amount)}</p>
        <hr />
        <ul>
          ${(order.items || []).map((item) => `<li>${escapeHtml(item.name)} x ${item.quantity} - ${formatCurrency(item.total)}</li>`).join('')}
        </ul>
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
};

const bindGlobalEvents = () => {
  window.addEventListener('hashchange', () => {
    const next = window.location.hash.replace('#', '') || 'dashboard';
    if (next !== state.activeSection) {
      setActiveSection(next);
    }
  });

  document.addEventListener('click', async (event) => {
    const sidebarButton = event.target.closest('[data-section]');
    if (sidebarButton) {
      toggleSidebar(false);
      await setActiveSection(sidebarButton.dataset.section);
      return;
    }

    if (event.target.closest('#sidebar-toggle')) {
      toggleSidebar(true);
      return;
    }

    if (event.target.closest('#admin-overlay')) {
      toggleSidebar(false);
      return;
    }

    if (event.target.closest('#sidebar-logout')) {
      clearSession();
      window.location.href = '/pages/login.html';
      return;
    }

    if (event.target.closest('#theme-toggle')) {
      setTheme(document.body.classList.contains('light-theme') ? 'dark' : 'light');
      return;
    }

    if (event.target.closest('#notifications-btn')) {
      openNotificationsModal();
      return;
    }

    if (event.target.closest('[data-close-modal]')) {
      closeModal();
      return;
    }

    if (event.target.closest('[data-refresh-overview]')) {
      await refreshAllCoreData();
      await setActiveSection(state.activeSection, true);
      showToast('Dashboard data refreshed.');
      return;
    }

    const pageButton = event.target.closest('[data-page-change]');
    if (pageButton) {
      const key = pageButton.dataset.pageChange;
      state.filters[key].page = Number(pageButton.dataset.page || 1);
      state[key] = null;
      await setActiveSection(key, true);
      return;
    }

    if (event.target.closest('[data-open-product-modal]')) {
      await openProductModal();
      return;
    }

    const editProduct = event.target.closest('[data-edit-product]');
    if (editProduct) {
      await openProductModal(editProduct.dataset.editProduct);
      return;
    }

    const viewProduct = event.target.closest('[data-view-product]');
    if (viewProduct) {
      window.open(`/pages/product.html?slug=${viewProduct.dataset.viewProduct}`, '_blank');
      return;
    }

    const deleteProduct = event.target.closest('[data-delete-product]');
    if (deleteProduct && window.confirm('Delete this product from the catalog?')) {
      await api.deleteProduct(deleteProduct.dataset.deleteProduct, state.session);
      showToast('Product deleted.');
      await refreshAllCoreData();
      state.products = null;
      await setActiveSection('products', true);
      return;
    }

    if (event.target.closest('[data-bulk-delete]') && state.selectedProducts.size) {
      if (!window.confirm(`Delete ${state.selectedProducts.size} selected products?`)) return;
      for (const productId of state.selectedProducts) {
        // Sequential deletion keeps the existing backend contracts simple.
        // eslint-disable-next-line no-await-in-loop
        await api.deleteProduct(productId, state.session);
      }
      state.selectedProducts.clear();
      showToast('Selected products deleted.');
      await refreshAllCoreData();
      state.products = null;
      await setActiveSection('products', true);
      return;
    }

    const orderButton = event.target.closest('[data-order-action]');
    if (orderButton) {
      await api.updateAdminOrder(
        orderButton.dataset.orderAction,
        { status: orderButton.dataset.nextStatus },
        state.session
      );
      showToast(`Order marked ${orderButton.dataset.nextStatus}.`);
      state.orders = null;
      state.overview = null;
      await setActiveSection('orders', true);
      return;
    }

    const orderDetails = event.target.closest('[data-view-order]');
    if (orderDetails) {
      openOrderModal(orderDetails.dataset.viewOrder);
      return;
    }

    if (event.target.closest('[data-export-orders]')) {
      await downloadCsv();
      showToast('Order CSV exported.');
      return;
    }

    const viewUser = event.target.closest('[data-view-user]');
    if (viewUser) {
      openUserModal(viewUser.dataset.viewUser);
      return;
    }

    const deleteUser = event.target.closest('[data-delete-user]');
    if (deleteUser && window.confirm('Delete this user account?')) {
      await api.deleteAdminUser(deleteUser.dataset.deleteUser, state.session);
      showToast('User deleted.');
      state.users = null;
      state.overview = null;
      await setActiveSection('users', true);
      return;
    }

    const reviewAction = event.target.closest('[data-review-action]');
    if (reviewAction) {
      await api.updateAdminReview(
        reviewAction.dataset.productId,
        reviewAction.dataset.reviewId,
        reviewAction.dataset.reviewAction,
        state.session
      );
      showToast('Review updated.');
      state.reviews = null;
      state.products = null;
      await setActiveSection('reviews', true);
      return;
    }

    if (event.target.closest('[data-open-coupon-modal]')) {
      openCouponModal();
      return;
    }

    const editCoupon = event.target.closest('[data-edit-coupon]');
    if (editCoupon) {
      openCouponModal(editCoupon.dataset.editCoupon);
      return;
    }

    const deleteCoupon = event.target.closest('[data-delete-coupon]');
    if (deleteCoupon && window.confirm('Delete this coupon?')) {
      await api.deleteCoupon(deleteCoupon.dataset.deleteCoupon, state.session);
      showToast('Coupon deleted.');
      state.coupons = null;
      await setActiveSection('coupons', true);
      return;
    }

    const printButton = event.target.closest('[data-print-order]');
    if (printButton) {
      printOrderInvoice(printButton.dataset.printOrder);
    }
  });

  document.addEventListener('change', async (event) => {
    const selectAll = event.target.closest('[data-select-all-products]');
    if (selectAll) {
      state.products?.items?.forEach((item) => {
        if (selectAll.checked) {
          state.selectedProducts.add(item.id);
        } else {
          state.selectedProducts.delete(item.id);
        }
      });
      await renderContent();
      return;
    }

    const productSelect = event.target.closest('[data-product-select]');
    if (productSelect) {
      if (productSelect.checked) {
        state.selectedProducts.add(productSelect.dataset.productSelect);
      } else {
        state.selectedProducts.delete(productSelect.dataset.productSelect);
      }
      await renderContent();
      return;
    }

    const filterInput = event.target.closest('[data-filter-section]');
    if (filterInput) {
      const section = filterInput.dataset.filterSection;
      const key = filterInput.dataset.filterKey;
      state.filters[section][key] = filterInput.value;
      state.filters[section].page = 1;
      state[section] = null;
      await setActiveSection(section, true);
      return;
    }

    const userRole = event.target.closest('[data-user-role]');
    if (userRole) {
      await api.updateAdminUser(userRole.dataset.userRole, { role: userRole.value }, state.session);
      showToast('User role updated.');
      state.users = null;
      await setActiveSection('users', true);
      return;
    }

    const userStatus = event.target.closest('[data-user-status]');
    if (userStatus) {
      await api.updateAdminUser(userStatus.dataset.userStatus, { status: userStatus.value }, state.session);
      showToast('User status updated.');
      state.users = null;
      await setActiveSection('users', true);
    }
  });

  document.addEventListener('submit', async (event) => {
    const form = event.target;

    if (form.matches('#global-search-form')) {
      event.preventDefault();
      const term = searchInput.value.trim();
      const meta = sectionMeta[state.activeSection];
      if (!meta.searchable) {
        showToast('Search is available in products, orders, users, and reviews.', 'error');
        return;
      }
      state.filters[state.activeSection].search = term;
      state.filters[state.activeSection].page = 1;
      state[state.activeSection] = null;
      await setActiveSection(state.activeSection, true);
      return;
    }

    if (form.matches('#product-form')) {
      event.preventDefault();
      const payload = await readProductPayload(form);
      const productId = form.dataset.productId;
      if (productId) {
        await api.updateProduct(productId, payload, state.session);
        showToast('Product updated.');
      } else {
        await api.createProduct(payload, state.session);
        showToast('Product created.');
      }
      closeModal();
      await refreshAllCoreData();
      state.products = null;
      await setActiveSection('products', true);
      return;
    }

    if (form.matches('#coupon-form')) {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = {
        code: String(formData.get('code') || '').trim().toUpperCase(),
        discount_percent: Number(formData.get('discount_percent') || 0),
        expires_at: formData.get('expires_at')
          ? new Date(String(formData.get('expires_at'))).toISOString()
          : null,
        active: formData.get('active') === 'on'
      };
      if (form.dataset.couponId) {
        await api.updateCoupon(form.dataset.couponId, payload, state.session);
        showToast('Coupon updated.');
      } else {
        await api.createCoupon(payload, state.session);
        showToast('Coupon created.');
      }
      closeModal();
      state.coupons = null;
      await setActiveSection('coupons', true);
      return;
    }

    if (form.matches('#settings-form')) {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      const response = await api.updateAdminSettings(payload, state.session);
      state.settings = response.settings;
      showToast('Settings saved.');
      await setActiveSection('settings', true);
    }
  });
};

const boot = async () => {
  setTheme(localStorage.getItem('electromart_admin_theme') || 'dark');
  bindGlobalEvents();
  updateClock();
  window.setInterval(updateClock, 60000);

  const allowed = await validateAdminSession();
  if (!allowed) return;
  await ensureOverview(true);
  setHero();
  await setActiveSection(state.activeSection, true);
};

boot().catch((error) => {
  contentRoot.innerHTML = renderEmpty(
    'ri-error-warning-line',
    'Unable to load admin dashboard',
    error.message || 'Unknown admin error.',
    '<a class="btn btn-primary" href="/">Back to storefront</a>'
  );
});
