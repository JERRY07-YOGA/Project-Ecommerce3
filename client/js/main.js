import { api } from './api.js';
import { aboutValues, categoryMeta, contactHighlights, faqItems, featuredBrands, heroSlides, supportHighlights } from './data.js';
import { fallbackCategories, fallbackProducts } from './fallbackCatalog.js';
import { footerTemplate, navbarTemplate } from './shellTemplates.js';
import { addCartItem, clearCart, clearSession, getState, removeCartItem, saveGuestOrder, setCart, setSession, setWishlist, toggleWishlistItem, updateCartQuantity } from './store.js';
import { buildProductArt, createSummary, formatCurrency, renderEmptyState, renderProductCard, renderStars, titleCase } from './ui.js';

const app = {
  products: fallbackProducts,
  categories: fallbackCategories,
  page: document.body.dataset.page,
  health: {
    name: 'ElectroMart',
    status: 'ok',
    supabase: 'client-demo'
  },
  editingProductId: null
};

const pageRoot = document.querySelector('#page-root');
const navbarRoot = document.querySelector('#navbar-root');
const footerRoot = document.querySelector('#footer-root');
const toastRoot = document.querySelector('#toast-root');

const getQuery = () => new URLSearchParams(window.location.search);
const getSession = () => getState().session;
const getCart = () => getState().cart;
const getWishlist = () => getState().wishlist;

const getBasePrefix = () => {
  const path = window.location.pathname.replace(/\\/g, '/');
  if (window.location.protocol === 'file:') {
    return path.includes('/pages/') ? '..' : '.';
  }
  if (path.startsWith('/client/pages/')) {
    return '/client';
  }
  if (path.startsWith('/client/')) {
    return '/client';
  }
  return '';
};

const isAdmin = () => getSession()?.user?.role === 'admin';

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastRoot.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
};

const escapeHtml = (value = '') =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const mergeCart = (localCart, remoteCart) => {
  const map = new Map();
  [...remoteCart, ...localCart].forEach((item) => {
    map.set(item.product_id, Math.max(map.get(item.product_id) || 0, Number(item.quantity)));
  });

  return [...map.entries()].map(([product_id, quantity]) => ({ product_id, quantity }));
};

const syncCustomerState = async () => {
  const session = getSession();
  if (!session?.access_token) {
    return;
  }

  try {
    const [cartResponse, wishlistResponse] = await Promise.all([
      api.getCart(session),
      api.getWishlist(session)
    ]);

    const remoteCart = (cartResponse.items || []).map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity
    }));
    const mergedCart = mergeCart(getCart(), remoteCart);
    setCart(mergedCart);
    await api.syncCart(mergedCart, session);

    const mergedWishlist = [...new Set([...(wishlistResponse.products || []).map((item) => item.id), ...getWishlist()])];
    setWishlist(mergedWishlist);
    await api.syncWishlist(mergedWishlist, session);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

const updateBadges = () => {
  const cartCount = getCart().reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = getWishlist().length;
  document.querySelectorAll('[data-cart-badge]').forEach((node) => {
    node.textContent = cartCount;
  });
  document.querySelectorAll('[data-wishlist-badge]').forEach((node) => {
    node.textContent = wishlistCount;
  });
  const accountLink = document.querySelector('[data-account-link]');
  if (accountLink) {
    accountLink.querySelector('span').textContent = getSession()?.user?.full_name ? 'Profile' : 'Account';
  }
};

const navigateToShopSearch = (term) => {
  const query = new URLSearchParams();
  if (term) {
    query.set('q', term);
  }
  window.location.href = `/pages/shop.html${query.toString() ? `?${query.toString()}` : ''}`;
};

const findProducts = (term) =>
  app.products.filter((product) =>
    [product.name, product.brand, product.category, ...(product.tags || [])]
      .join(' ')
      .toLowerCase()
      .includes(term.toLowerCase())
  );

const renderSearchSuggestions = (input, container) => {
  const term = input.value.trim();
  if (term.length < 2) {
    container.classList.remove('active');
    container.innerHTML = '';
    return;
  }

  const results = findProducts(term).slice(0, 5);
  if (!results.length) {
    container.classList.add('active');
    container.innerHTML = `<div class="search-suggestion"><div></div><div>No results found.</div><strong></strong></div>`;
    return;
  }

  container.classList.add('active');
  container.innerHTML = results
    .map(
      (product) => `
        <a class="search-suggestion" href="/pages/product.html?slug=${product.slug}">
          <div class="search-art"><img src="${buildProductArt(product)}" alt="${product.name}"></div>
          <div>
            <strong>${product.name}</strong>
            <div class="helper">${product.brand} · ${titleCase(product.category)}</div>
          </div>
          <strong>${formatCurrency(product.price)}</strong>
        </a>
      `
    )
    .join('');
};

const rewriteShellPaths = () => {
  const basePrefix = getBasePrefix();
  [...navbarRoot.querySelectorAll('[href^="/"]'), ...footerRoot.querySelectorAll('[href^="/"]')].forEach((link) => {
    link.setAttribute('href', `${basePrefix}${link.getAttribute('href')}`);
  });
  [...navbarRoot.querySelectorAll('[src^="/"]'), ...footerRoot.querySelectorAll('[src^="/"]')].forEach((asset) => {
    asset.setAttribute('src', `${basePrefix}${asset.getAttribute('src')}`);
  });
};

const loadShell = async () => {
  navbarRoot.innerHTML = navbarTemplate;
  footerRoot.innerHTML = footerTemplate;
  rewriteShellPaths();

  try {
    const [navbar, footer] = await Promise.all([
      fetch('/components/navbar.html').then((response) => {
        if (!response.ok) throw new Error('Navbar failed');
        return response.text();
      }),
      fetch('/components/footer.html').then((response) => {
        if (!response.ok) throw new Error('Footer failed');
        return response.text();
      })
    ]);
    navbarRoot.innerHTML = navbar;
    footerRoot.innerHTML = footer;
    rewriteShellPaths();
  } catch (_error) {
    return;
  }
};

const createSection = (title, subtitle, products, limit = 4) => `
  <section class="section-block">
    <div class="section-head">
      <div>
        <span class="pill"><i class="ri-sparkling-2-line"></i> Curated Collection</span>
        <h2 class="section-title">${title}</h2>
        <p>${subtitle}</p>
      </div>
      <a class="btn btn-secondary" href="/pages/shop.html">Browse All</a>
    </div>
    <div class="product-grid">
      ${products.slice(0, limit).map((product) => renderProductCard(product, getWishlist())).join('')}
    </div>
  </section>
`;

const renderHome = () => {
  const trending = app.products.filter((product) => product.trending);
  const flashSale = app.products.filter((product) => product.flashSale);
  const bestSellers = app.products.filter((product) => product.bestSeller);
  const featured = app.products.filter((product) => product.featured);
  const categories = app.categories.slice(0, 5);

  pageRoot.innerHTML = `
    <section class="hero-grid">
      <div class="hero-swiper-wrap">
        <div class="swiper hero-swiper">
          <div class="swiper-wrapper">
            ${heroSlides
              .map(
                (slide) => `
                  <div class="swiper-slide hero-slide" style="--hero-start:${slide.palette[0]};--hero-mid:${slide.palette[1]};--hero-end:${slide.palette[2]};">
                    <div class="hero-copy">
                      <span class="pill"><i class="ri-flashlight-line"></i> ${slide.eyebrow}</span>
                      <h1 class="hero-title">${slide.title}</h1>
                      <p>${slide.copy}</p>
                      <div class="hero-actions">
                        <a href="${slide.ctaHref}" class="btn btn-primary">${slide.ctaLabel}</a>
                        <a href="${slide.secondaryHref}" class="btn btn-secondary">${slide.secondaryLabel}</a>
                      </div>
                    </div>
                    <div class="hero-visual">
                      <div class="hero-orbit">
                        <div class="hero-device"></div>
                        <div class="hero-stats">
                          ${slide.stats
                            .map(
                              (stat) => `
                                <div class="hero-stat">
                                  <strong>${stat.value}</strong>
                                  <span>${stat.label}</span>
                                </div>
                              `
                            )
                            .join('')}
                        </div>
                      </div>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
          <div class="swiper-pagination"></div>
        </div>
      </div>

      <aside class="hero-aside">
        <div>
          <span class="pill"><i class="ri-store-3-line"></i> Storefront Status</span>
          <h2 class="section-title">Built Like A Real Premium Marketplace</h2>
          <p>${app.health?.supabase === 'connected' ? 'Supabase is connected and syncing live customer data.' : 'Demo backend is active so you can test the entire experience immediately.'}</p>
        </div>
        <div class="mini-stat-grid">
          <div class="mini-stat">
            <strong>${app.products.length}</strong>
            <span>Seeded premium products</span>
          </div>
          <div class="mini-stat">
            <strong>${app.categories.length}</strong>
            <span>Connected categories</span>
          </div>
          <div class="mini-stat">
            <strong>1 Click</strong>
            <span>Wishlist and cart actions</span>
          </div>
          <div class="mini-stat">
            <strong>100%</strong>
            <span>Responsive sections</span>
          </div>
        </div>
        <div class="support-grid">
          ${supportHighlights
            .map(
              (item) => `
                <article class="support-card">
                  <i class="${item.icon}"></i>
                  <h3>${item.title}</h3>
                  <p>${item.copy}</p>
                </article>
              `
            )
            .join('')}
        </div>
      </aside>
    </section>

    <section class="section-block">
      <div class="section-head">
        <div>
          <span class="pill"><i class="ri-stack-line"></i> Categories</span>
          <h2 class="section-title">Explore By Collection</h2>
          <p>Jump straight into the categories shaping modern setups, entertainment, and smart living.</p>
        </div>
      </div>
      <div class="categories-grid">
        ${categories
          .map((category) => {
            const meta = categoryMeta[category.slug] || {
              icon: 'ri-apps-2-line',
              description: 'Explore the latest arrivals and trusted recommendations.'
            };
            return `
              <a href="/pages/category.html?slug=${category.slug}" class="category-card">
                <i class="${meta.icon}"></i>
                <h3>${category.name}</h3>
                <p>${meta.description}</p>
                <span class="helper">${category.count} products</span>
              </a>
            `;
          })
          .join('')}
      </div>
    </section>

    ${createSection('Trending Right Now', 'Fast-moving products getting the strongest attention this week.', trending)}
    ${createSection('Flash Sales', 'Time-sensitive offers across performance, entertainment, and creator gear.', flashSale)}
    ${createSection('Best Sellers', 'Reliable top performers customers keep coming back for.', bestSellers)}

    <section class="section-block">
      <div class="section-head">
        <div>
          <span class="pill"><i class="ri-building-4-line"></i> Featured Brands</span>
          <h2 class="section-title">Trusted Premium Labels</h2>
          <p>ElectroMart combines flagship brands with boutique product curation for elevated buying confidence.</p>
        </div>
      </div>
      <div class="brands-grid">
        ${featuredBrands
          .map(
            (brand) => `
              <article class="brand-card">
                <span class="product-badge">${brand}</span>
                <h3>${brand}</h3>
                <p>Premium catalog featuring performance-focused products, smart design, and dependable reviews.</p>
              </article>
            `
          )
          .join('')}
      </div>
    </section>

    ${createSection('Featured Picks', 'Handpicked products with standout craftsmanship and value.', featured)}

    <section class="section-block">
      <div class="page-hero">
        <div class="section-head">
          <div>
            <span class="pill"><i class="ri-mail-open-line"></i> Newsletter</span>
            <h2 class="section-title">Stay Ahead Of Launch Drops And Exclusive Offers</h2>
            <p>Get early access to curated launches, bundle recommendations, and flash sale alerts.</p>
          </div>
        </div>
        <form class="footer-newsletter" data-newsletter-form>
          <input type="email" name="email" placeholder="Enter your email address" required />
          <button class="btn btn-primary" type="submit">Subscribe</button>
        </form>
      </div>
    </section>
  `;
};

const renderShop = () => {
  const query = getQuery();
  const selectedCategory = query.get('category') || 'all';
  const searchTerm = query.get('q') || '';
  const tag = query.get('tag') || '';
  const sort = query.get('sort') || 'featured';

  let filtered = [...app.products];

  if (selectedCategory !== 'all') {
    filtered = filtered.filter((product) => product.category === selectedCategory);
  }

  if (searchTerm) {
    filtered = filtered.filter((product) =>
      [product.name, product.brand, product.category, ...(product.tags || [])]
        .join(' ')
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );
  }

  if (tag) {
    filtered = filtered.filter((product) => Boolean(product[tag]) || product.badge === tag);
  }

  if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
  if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating);
  if (sort === 'featured') filtered.sort((a, b) => Number(b.featured) - Number(a.featured));

  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-store-2-line"></i> Shop</span>
          <h1 class="page-title">Premium Electronics For Work, Play, And Home</h1>
          <p>Browse the full ElectroMart catalog with live filtering, fast search, and premium product storytelling.</p>
        </div>
        <div class="highlight-banner">
          <div class="metric"><strong>${filtered.length}</strong><span>Products matching</span></div>
          <div class="metric"><strong>${app.categories.length}</strong><span>Active collections</span></div>
          <div class="metric"><strong>Secure</strong><span>Saved cart state</span></div>
        </div>
      </div>
    </section>

    <section class="section-block content-card">
      <div class="toolbar">
        <div>
          <strong>Filter by collection</strong>
          <div class="chip-row">
            <a class="chip ${selectedCategory === 'all' ? 'active' : ''}" href="/pages/shop.html">All</a>
            ${app.categories
              .map(
                (category) => `
                  <a class="chip ${selectedCategory === category.slug ? 'active' : ''}" href="/pages/shop.html?category=${category.slug}">
                    ${category.name}
                  </a>
                `
              )
              .join('')}
          </div>
        </div>
        <div class="toolbar-row">
          <input class="input" id="shop-search" type="search" placeholder="Search this catalog" value="${escapeHtml(searchTerm)}" />
          <select id="shop-sort">
            <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Featured</option>
            <option value="rating" ${sort === 'rating' ? 'selected' : ''}>Top Rated</option>
            <option value="price-asc" ${sort === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price-desc" ${sort === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
          </select>
        </div>
      </div>
      <div class="chip-row">
        <a class="chip ${tag === 'trending' ? 'active' : ''}" href="/pages/shop.html?tag=trending">Trending</a>
        <a class="chip ${tag === 'flashSale' ? 'active' : ''}" href="/pages/shop.html?tag=flashSale">Flash Sale</a>
        <a class="chip ${tag === 'bestSeller' ? 'active' : ''}" href="/pages/shop.html?tag=bestSeller">Best Seller</a>
        <a class="chip ${tag === 'deal' ? 'active' : ''}" href="/pages/shop.html?tag=deal">Deals</a>
      </div>
    </section>

    <section class="section-block">
      ${
        filtered.length
          ? `<div class="product-grid">${filtered.map((product) => renderProductCard(product, getWishlist())).join('')}</div>`
          : renderEmptyState('ri-search-line', 'No products matched', 'Try a different term, a broader category, or one of the curated filters above.', 'Reset Filters', '/pages/shop.html')
      }
    </section>
  `;

  document.querySelector('#shop-search')?.addEventListener('change', (event) => {
    const params = getQuery();
    const value = event.target.value.trim();
    if (value) params.set('q', value);
    else params.delete('q');
    window.location.href = `/pages/shop.html?${params.toString()}`;
  });

  document.querySelector('#shop-sort')?.addEventListener('change', (event) => {
    const params = getQuery();
    params.set('sort', event.target.value);
    window.location.href = `/pages/shop.html?${params.toString()}`;
  });
};

const renderProduct = () => {
  const slug = getQuery().get('slug');
  const product = app.products.find((item) => item.slug === slug) || app.products[0];
  const related = app.products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);

  pageRoot.innerHTML = `
    <section class="section-block detail-layout">
      <div class="detail-gallery">
        <div class="detail-stage" id="detail-stage">
          <img id="detail-stage-image" src="${buildProductArt(product, 0)}" alt="${product.name}" />
        </div>
        <div class="thumb-row">
          ${[0, 1, 2, 3]
            .map(
              (variant) => `
                <button class="thumb ${variant === 0 ? 'active' : ''}" type="button" data-thumb="${variant}">
                  <img src="${buildProductArt(product, variant)}" alt="${product.name} view ${variant + 1}">
                </button>
              `
            )
            .join('')}
        </div>
      </div>
      <div class="detail-copy">
        <span class="product-badge">${product.badge}</span>
        <h1 class="page-title">${product.name}</h1>
        <div class="rating-row">
          ${renderStars(product.rating)}
          <span>${product.rating.toFixed(1)} rating · ${product.reviewCount} verified reviews</span>
        </div>
        <p>${product.description}</p>
        <div class="price-row">
          <strong>${formatCurrency(product.price)}</strong>
          <s>${formatCurrency(product.oldPrice || product.price)}</s>
        </div>
        <div class="tag-row">
          ${product.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}
        </div>
        <div class="product-actions">
          <div class="qty-control">
            <button type="button" data-detail-qty="-1"><i class="ri-subtract-line"></i></button>
            <strong id="detail-qty">1</strong>
            <button type="button" data-detail-qty="1"><i class="ri-add-line"></i></button>
          </div>
          <button class="btn btn-primary" type="button" data-add-to-cart="${product.id}" data-qty-source="detail-qty">Add to Cart</button>
          <button class="btn btn-secondary" type="button" data-buy-now="${product.id}" data-qty-source="detail-qty">Buy Now</button>
          <button class="btn btn-ghost ${getWishlist().includes(product.id) ? 'wishlist-btn active' : ''}" type="button" data-toggle-wishlist="${product.id}">
            <i class="${getWishlist().includes(product.id) ? 'ri-heart-3-fill' : 'ri-heart-3-line'}"></i>
            Wishlist
          </button>
        </div>
        <div class="section-block">
          <div class="info-card">
            <i class="ri-truck-line"></i>
            <h3>Delivery Promise</h3>
            <p>${product.delivery}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section-block content-card">
      <div class="section-head">
        <div>
          <h2 class="section-title">Specifications</h2>
          <p>Everything you need before adding it to your setup.</p>
        </div>
      </div>
      <div class="spec-list">
        ${Object.entries(product.specifications)
          .map(
            ([key, value]) => `
              <div class="spec-item">
                <strong>${titleCase(key)}</strong>
                <span class="helper">${value}</span>
              </div>
            `
          )
          .join('')}
      </div>
    </section>

    <section class="section-block content-card">
      <div class="section-head">
        <div>
          <h2 class="section-title">Customer Reviews</h2>
          <p>Trusted feedback from buyers already using this product.</p>
        </div>
      </div>
      <div class="review-list">
        ${product.reviews
          .map(
            (review) => `
              <article class="review-card">
                <div class="rating-row">${renderStars(review.rating)}<strong>${review.author}</strong></div>
                <p>${review.comment}</p>
              </article>
            `
          )
          .join('')}
      </div>
    </section>

    ${createSection('Related Products', 'More recommendations from the same collection.', related, 4)}
  `;

  document.querySelectorAll('[data-thumb]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-thumb]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      document.querySelector('#detail-stage-image').src = buildProductArt(product, Number(button.dataset.thumb));
    });
  });

  document.querySelectorAll('[data-detail-qty]').forEach((button) => {
    button.addEventListener('click', () => {
      const counter = document.querySelector('#detail-qty');
      const nextValue = Math.max(1, Number(counter.textContent) + Number(button.dataset.detailQty));
      counter.textContent = String(nextValue);
    });
  });
};

const renderCart = () => {
  const summary = createSummary(app.products, getCart());

  pageRoot.innerHTML = summary.lines.length
    ? `
      <section class="page-hero">
        <div class="page-intro">
          <div>
            <span class="pill"><i class="ri-shopping-bag-3-line"></i> Cart</span>
            <h1 class="page-title">Review Your Premium Picks</h1>
            <p>Adjust quantities, keep favorites, and move directly into a clean checkout flow.</p>
          </div>
        </div>
      </section>
      <section class="section-block cart-layout">
        <div class="cart-card">
          <div class="cart-items">
            ${summary.lines
              .map(
                (line) => `
                  <article class="cart-line">
                    <div class="cart-art"><img src="${buildProductArt(line.product)}" alt="${line.product.name}"></div>
                    <div>
                      <span class="product-badge">${line.product.badge}</span>
                      <h3>${line.product.name}</h3>
                      <p class="helper">${line.product.shortDescription}</p>
                      <div class="cart-item-actions">
                        <div class="qty-control">
                          <button type="button" data-update-cart="${line.product.id}" data-qty-delta="-1"><i class="ri-subtract-line"></i></button>
                          <strong>${line.quantity}</strong>
                          <button type="button" data-update-cart="${line.product.id}" data-qty-delta="1"><i class="ri-add-line"></i></button>
                        </div>
                        <button class="btn btn-secondary" type="button" data-remove-cart="${line.product.id}">Remove</button>
                      </div>
                    </div>
                    <strong>${formatCurrency(line.total)}</strong>
                  </article>
                `
              )
              .join('')}
          </div>
        </div>
        <aside class="summary-card">
          <h2>Order Summary</h2>
          <div class="summary-line"><span>Items (${summary.quantity})</span><strong>${formatCurrency(summary.subtotal)}</strong></div>
          <div class="summary-line"><span>Shipping</span><strong>${summary.shipping ? formatCurrency(summary.shipping) : 'Free'}</strong></div>
          <div class="summary-line"><span>Premium savings</span><strong>- ${formatCurrency(summary.discount)}</strong></div>
          <div class="summary-line total"><span>Total</span><strong>${formatCurrency(summary.grandTotal)}</strong></div>
          <p class="note">Secure checkout with cards, UPI, EMI, and saved delivery details.</p>
          <div class="checkout-actions">
            <a class="btn btn-primary" href="/pages/checkout.html">Proceed to Checkout</a>
            <a class="btn btn-secondary" href="/pages/shop.html">Continue Shopping</a>
          </div>
        </aside>
      </section>
    `
    : renderEmptyState('ri-shopping-cart-line', 'Your cart is empty', 'Start with our curated shop and build your next premium setup.', 'Browse Shop', '/pages/shop.html');
};

const renderWishlist = () => {
  const products = app.products.filter((product) => getWishlist().includes(product.id));
  pageRoot.innerHTML = products.length
    ? `
      <section class="page-hero">
        <div class="page-intro">
          <div>
            <span class="pill"><i class="ri-heart-3-line"></i> Wishlist</span>
            <h1 class="page-title">Saved For Your Next Upgrade</h1>
            <p>Keep track of favorites and move them into your cart whenever you are ready.</p>
          </div>
        </div>
      </section>
      <section class="section-block content-card">
        <div class="wishlist-items">
          ${products
            .map(
              (product) => `
                <article class="wishlist-line">
                  <div class="wishlist-art"><img src="${buildProductArt(product)}" alt="${product.name}"></div>
                  <div>
                    <span class="product-badge">${product.badge}</span>
                    <h3>${product.name}</h3>
                    <p class="helper">${product.shortDescription}</p>
                    <div class="price-row">
                      <strong>${formatCurrency(product.price)}</strong>
                      <s>${formatCurrency(product.oldPrice || product.price)}</s>
                    </div>
                    <div class="cart-item-actions">
                      <button class="btn btn-primary" type="button" data-add-to-cart="${product.id}">Add to Cart</button>
                      <button class="btn btn-secondary" type="button" data-toggle-wishlist="${product.id}">Remove</button>
                    </div>
                  </div>
                  <a class="btn btn-ghost" href="/pages/product.html?slug=${product.slug}">View</a>
                </article>
              `
            )
            .join('')}
        </div>
      </section>
    `
    : renderEmptyState('ri-heart-3-line', 'Your wishlist is empty', 'Save standout products as you browse the catalog.', 'Explore Products', '/pages/shop.html');
};

const renderCheckout = () => {
  const summary = createSummary(app.products, getCart());
  pageRoot.innerHTML = summary.lines.length
    ? `
      <section class="page-hero">
        <div class="page-intro">
          <div>
            <span class="pill"><i class="ri-secure-payment-line"></i> Checkout</span>
            <h1 class="page-title">Fast, Clear, Premium Checkout</h1>
            <p>Complete your order with saved cart state, professional summaries, and flexible payment options.</p>
          </div>
        </div>
      </section>
      <section class="section-block checkout-layout">
        <div class="form-card">
          <form id="checkout-form" class="checkout-form">
            <div class="form-grid two-col">
              <input type="text" name="fullName" placeholder="Full name" value="${escapeHtml(getSession()?.user?.full_name || '')}" required />
              <input type="tel" name="phone" placeholder="Phone number" value="${escapeHtml(getSession()?.user?.phone || '')}" required />
            </div>
            <input type="email" name="email" placeholder="Email address" value="${escapeHtml(getSession()?.user?.email || '')}" required />
            <textarea name="address" rows="5" placeholder="Shipping address" required>${escapeHtml(getSession()?.user?.address || '')}</textarea>
            <div class="payment-option">
              <input type="radio" checked name="paymentMethod" value="UPI / Card" />
              <div>
                <strong>UPI / Card / Wallet</strong>
                <p class="helper">Secure payment with instant confirmation.</p>
              </div>
            </div>
            <div class="payment-option">
              <input type="radio" name="paymentMethod" value="No-Cost EMI" />
              <div>
                <strong>No-Cost EMI</strong>
                <p class="helper">Split eligible orders into manageable monthly payments.</p>
              </div>
            </div>
            <div class="payment-option">
              <input type="radio" name="paymentMethod" value="Cash on Delivery" />
              <div>
                <strong>Cash on Delivery</strong>
                <p class="helper">Available in demo mode for storefront testing.</p>
              </div>
            </div>
            <button class="btn btn-primary" type="submit">Place Order</button>
          </form>
        </div>
        <aside class="summary-card">
          <h2>Your Summary</h2>
          ${summary.lines
            .map(
              (line) => `
                <div class="summary-line">
                  <span>${line.product.name} × ${line.quantity}</span>
                  <strong>${formatCurrency(line.total)}</strong>
                </div>
              `
            )
            .join('')}
          <div class="summary-line"><span>Subtotal</span><strong>${formatCurrency(summary.subtotal)}</strong></div>
          <div class="summary-line"><span>Shipping</span><strong>${summary.shipping ? formatCurrency(summary.shipping) : 'Free'}</strong></div>
          <div class="summary-line"><span>Savings</span><strong>- ${formatCurrency(summary.discount)}</strong></div>
          <div class="summary-line total"><span>Final total</span><strong>${formatCurrency(summary.grandTotal)}</strong></div>
        </aside>
      </section>
    `
    : renderEmptyState('ri-secure-payment-line', 'Your cart is empty', 'Add products before heading to checkout.', 'Go to Shop', '/pages/shop.html');
};

const renderOrders = async () => {
  const session = getSession();
  let orders = getState().guestOrders || [];

  if (session?.access_token) {
    try {
      const response = await api.getOrders(session);
      orders = response.orders || [];
    } catch (_error) {
      orders = getState().guestOrders || [];
    }
  }

  pageRoot.innerHTML = orders.length
    ? `
      <section class="page-hero">
        <div class="page-intro">
          <div>
            <span class="pill"><i class="ri-truck-line"></i> Orders</span>
            <h1 class="page-title">Everything You’ve Ordered</h1>
            <p>Track past purchases, review order summaries, and stay up to date on fulfillment.</p>
          </div>
        </div>
      </section>
      <section class="section-block orders-grid">
        ${orders
          .map(
            (order) => `
              <article class="order-card">
                <div class="order-head">
                  <div>
                    <span class="product-badge">${order.status}</span>
                    <h3>${order.order_number || order.id}</h3>
                  </div>
                  <strong>${formatCurrency(order.totals?.grandTotal || order.totals?.total || 0)}</strong>
                </div>
                <p class="helper">${new Date(order.created_at || Date.now()).toLocaleString()}</p>
                <div class="review-list">
                  ${(order.items || [])
                    .map(
                      (item) => `
                        <div class="spec-item">
                          <span>${item.name} × ${item.quantity}</span>
                          <strong>${formatCurrency(item.total)}</strong>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              </article>
            `
          )
          .join('')}
      </section>
    `
    : renderEmptyState('ri-file-list-3-line', 'No orders yet', 'When you place your first order, it will appear here with status and totals.', 'Start Shopping', '/pages/shop.html');
};

const renderAuthPage = (mode) => {
  const isLogin = mode === 'login';
  pageRoot.innerHTML = `
    <section class="section-block">
      <div class="detail-layout">
        <div class="page-hero">
          <span class="pill"><i class="ri-lock-line"></i> ${isLogin ? 'Welcome Back' : 'Create Account'}</span>
          <h1 class="page-title">${isLogin ? 'Access Your ElectroMart Account' : 'Join ElectroMart In Seconds'}</h1>
          <p>${isLogin ? 'Log in to sync your cart, wishlist, and order history.' : 'Create an account to save products, complete checkout faster, and manage orders.'}</p>
          <div class="values-grid">
            ${aboutValues
              .map(
                (value) => `
                  <article class="value-card">
                    <i class="${value.icon}"></i>
                    <h3>${value.title}</h3>
                    <p>${value.copy}</p>
                  </article>
                `
              )
              .join('')}
          </div>
        </div>
        <div class="form-card">
          <form id="${mode}-form" class="auth-form">
            ${!isLogin ? '<input type="text" name="fullName" placeholder="Full name" required />' : ''}
            <input type="email" name="email" placeholder="Email address" required />
            <input type="password" name="password" placeholder="Password" required />
            <button class="btn btn-primary" type="submit">${isLogin ? 'Login' : 'Create Account'}</button>
            <p class="helper">${isLogin ? 'Need an account?' : 'Already registered?'} <a href="/pages/${isLogin ? 'signup' : 'login'}.html">${isLogin ? 'Sign up here' : 'Login here'}</a></p>
          </form>
        </div>
      </div>
    </section>
  `;
};

const renderProfile = async () => {
  const session = getSession();
  if (!session?.user) {
    pageRoot.innerHTML = renderEmptyState('ri-user-3-line', 'Please login first', 'Your profile, order sync, and admin tools live here once you are signed in.', 'Go to Login', '/pages/login.html');
    return;
  }

  let orders = [];
  if (session.access_token) {
    try {
      orders = (await api.getOrders(session)).orders || [];
    } catch (_error) {
      orders = [];
    }
  }

  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-user-settings-line"></i> Profile</span>
          <h1 class="page-title">${session.user.full_name || 'ElectroMart Customer'}</h1>
          <p>Manage your account details, synced preferences, and ${isAdmin() ? 'admin storefront controls' : 'purchase history'} from one place.</p>
        </div>
        <div class="metrics-grid">
          <div class="metric"><strong>${getCart().length}</strong><span>Cart items</span></div>
          <div class="metric"><strong>${getWishlist().length}</strong><span>Wishlist items</span></div>
          <div class="metric"><strong>${orders.length}</strong><span>Orders placed</span></div>
        </div>
      </div>
    </section>

    <section class="section-block profile-layout">
      <div class="form-card">
        <h2>Account Details</h2>
        <form id="profile-form" class="profile-form">
          <input type="text" name="full_name" value="${escapeHtml(session.user.full_name || '')}" placeholder="Full name" required />
          <input type="tel" name="phone" value="${escapeHtml(session.user.phone || '')}" placeholder="Phone" />
          <textarea name="address" rows="4" placeholder="Address">${escapeHtml(session.user.address || '')}</textarea>
          <div class="profile-actions">
            <button class="btn btn-primary" type="submit">Save Profile</button>
            <button class="btn btn-secondary" type="button" id="logout-button">Logout</button>
          </div>
        </form>
      </div>
      <aside class="summary-card">
        <h2>Quick Summary</h2>
        <div class="summary-line"><span>Email</span><strong>${session.user.email}</strong></div>
        <div class="summary-line"><span>Role</span><strong>${titleCase(session.user.role)}</strong></div>
        <div class="summary-line"><span>Saved wishlist</span><strong>${getWishlist().length}</strong></div>
        <div class="summary-line"><span>Synced orders</span><strong>${orders.length}</strong></div>
        ${
          isAdmin()
            ? '<a class="btn btn-primary" href="/pages/admin.html"><i class="ri-dashboard-line"></i>Open Admin Dashboard</a>'
            : ''
        }
      </aside>
    </section>

    ${isAdmin() ? renderAdminPanel() : ''}
  `;

  if (isAdmin()) {
    bindAdminPanel();
  }
};

const renderAdminPanel = () => `
  <section class="section-block">
    <div class="content-card">
      <div class="section-head">
        <div>
          <span class="pill"><i class="ri-shield-star-line"></i> Admin Controls</span>
          <h2 class="section-title">Manage Products And Orders</h2>
          <p>Add new products, update catalog entries, delete inventory, and monitor order status in one place.</p>
        </div>
      </div>
      <div class="profile-layout">
        <div class="form-card">
          <form id="admin-product-form" class="admin-form">
            <div class="form-grid two-col">
              <input type="text" name="name" placeholder="Product name" required />
              <input type="text" name="brand" placeholder="Brand" required />
            </div>
            <div class="form-grid two-col">
              <input type="text" name="category" placeholder="Category slug" required />
              <input type="text" name="badge" placeholder="Badge" required />
            </div>
            <div class="form-grid two-col">
              <input type="number" name="price" placeholder="Price" required />
              <input type="number" name="oldPrice" placeholder="Old price" required />
            </div>
            <div class="form-grid two-col">
              <input type="number" name="stock" placeholder="Stock" required />
              <input type="text" name="tags" placeholder="Tags separated by commas" />
            </div>
            <input type="text" name="shortDescription" placeholder="Short description" required />
            <textarea name="description" rows="4" placeholder="Full description" required></textarea>
            <textarea name="specifications" rows="4" placeholder="Specifications, one per line. Example: display: 6.7-inch OLED"></textarea>
            <input type="text" name="palette" placeholder="Visual palette colors separated by commas" />
            <div class="form-grid two-col">
              <label class="payment-option"><input type="checkbox" name="featured" /> <span>Featured</span></label>
              <label class="payment-option"><input type="checkbox" name="trending" /> <span>Trending</span></label>
            </div>
            <div class="form-grid two-col">
              <label class="payment-option"><input type="checkbox" name="flashSale" /> <span>Flash sale</span></label>
              <label class="payment-option"><input type="checkbox" name="bestSeller" /> <span>Best seller</span></label>
            </div>
            <label class="payment-option"><input type="checkbox" name="deal" /> <span>Deal</span></label>
            <div class="admin-actions">
              <button class="btn btn-primary" type="submit">Save Product</button>
              <button class="btn btn-secondary" id="admin-reset" type="button">Reset Form</button>
            </div>
          </form>
        </div>
        <aside class="summary-card">
          <h2>Catalog</h2>
          <div class="admin-product-list">
            ${app.products
              .slice(0, 8)
              .map(
                (product) => `
                  <article class="admin-product-item">
                    <div class="admin-product-art"><img src="${buildProductArt(product)}" alt="${product.name}"></div>
                    <h3>${product.name}</h3>
                    <p class="helper">${product.brand} · ${titleCase(product.category)}</p>
                    <div class="admin-actions">
                      <button class="btn btn-secondary" type="button" data-admin-edit="${product.id}">Edit</button>
                      <button class="btn btn-ghost" type="button" data-admin-delete="${product.id}">Delete</button>
                    </div>
                  </article>
                `
              )
              .join('')}
          </div>
        </aside>
      </div>
      <div class="section-block">
        <div class="section-head">
          <div>
            <h2 class="section-title">Recent Orders</h2>
            <p>Review status updates for the latest incoming purchases.</p>
          </div>
        </div>
        <div id="admin-orders" class="review-list"></div>
      </div>
    </div>
  </section>
`;

const renderAbout = () => {
  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-building-line"></i> About ElectroMart</span>
          <h1 class="page-title">A Premium Marketplace For Modern Electronics</h1>
          <p>ElectroMart is designed to feel trustworthy, elevated, and fast, combining premium visual design with a real purchase-ready product flow.</p>
        </div>
      </div>
    </section>
    <section class="section-block values-grid">
      ${aboutValues
        .map(
          (value) => `
            <article class="value-card">
              <i class="${value.icon}"></i>
              <h3>${value.title}</h3>
              <p>${value.copy}</p>
            </article>
          `
        )
        .join('')}
    </section>
    <section class="section-block content-card">
      <div class="info-grid">
        <article class="info-card">
          <i class="ri-focus-3-line"></i>
          <h3>Design-Led Experience</h3>
          <p>We prioritize clarity, motion, premium color direction, and highly scannable product storytelling.</p>
        </article>
        <article class="info-card">
          <i class="ri-stackshare-line"></i>
          <h3>Full-Stack Foundations</h3>
          <p>Cart, wishlist, auth, order placement, and admin flows are wired through a real API structure.</p>
        </article>
        <article class="info-card">
          <i class="ri-database-2-line"></i>
          <h3>Supabase Ready</h3>
          <p>Switch from demo mode to Supabase-backed persistence by adding credentials and the included schema.</p>
        </article>
      </div>
    </section>
  `;
};

const renderContact = () => {
  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-customer-service-line"></i> Contact</span>
          <h1 class="page-title">Support That Feels Human And Fast</h1>
          <p>Reach out for order help, product questions, or partnership inquiries.</p>
        </div>
      </div>
    </section>
    <section class="section-block detail-layout">
      <div class="content-card">
        <form id="contact-form" class="auth-form">
          <input type="text" name="name" placeholder="Full name" required />
          <input type="email" name="email" placeholder="Email address" required />
          <textarea name="message" rows="6" placeholder="How can we help?" required></textarea>
          <button class="btn btn-primary" type="submit">Send Message</button>
        </form>
      </div>
      <aside class="summary-card">
        <h2>Reach Us</h2>
        ${contactHighlights
          .map(
            (item) => `
              <div class="contact-line">
                <span><i class="${item.icon}"></i> ${item.label}</span>
                <strong>${item.value}</strong>
              </div>
            `
          )
          .join('')}
      </aside>
    </section>
  `;
};

const renderFaq = () => {
  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-question-line"></i> FAQ</span>
          <h1 class="page-title">Answers To Common ElectroMart Questions</h1>
          <p>Everything you need to understand how the storefront, sync, admin mode, and ordering work.</p>
        </div>
      </div>
    </section>
    <section class="section-block faq-grid">
      ${faqItems
        .map(
          (item, index) => `
            <article class="faq-item ${index === 0 ? 'active' : ''}">
              <button type="button" data-faq-toggle>
                <span>${item.question}</span>
                <i class="ri-arrow-down-s-line"></i>
              </button>
              <div class="faq-answer">${item.answer}</div>
            </article>
          `
        )
        .join('')}
    </section>
  `;
};

const renderCategory = () => {
  const slug = getQuery().get('slug') || app.categories[0]?.slug || 'smartphones';
  const category = app.categories.find((item) => item.slug === slug) || {
    slug,
    name: titleCase(slug),
    count: 0
  };
  const meta = categoryMeta[slug] || {
    icon: 'ri-apps-2-line',
    description: 'Explore curated premium products in this collection.'
  };
  const products = app.products.filter((product) => product.category === slug);

  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="${meta.icon}"></i> Category</span>
          <h1 class="page-title">${category.name}</h1>
          <p>${meta.description}</p>
        </div>
        <div class="highlight-banner">
          <div class="metric"><strong>${products.length}</strong><span>Products</span></div>
          <div class="metric"><strong>Premium</strong><span>Curated quality</span></div>
          <div class="metric"><strong>Responsive</strong><span>Seamless browsing</span></div>
        </div>
      </div>
    </section>
    <section class="section-block">
      ${
        products.length
          ? `<div class="product-grid">${products.map((product) => renderProductCard(product, getWishlist())).join('')}</div>`
          : renderEmptyState('ri-folder-warning-line', 'No products in this category yet', 'Add inventory from the admin panel or browse the full catalog.', 'View All Products', '/pages/shop.html')
      }
    </section>
  `;
};

const renderDeals = () => {
  const deals = app.products.filter((product) => product.deal || product.flashSale);
  pageRoot.innerHTML = `
    <section class="page-hero">
      <div class="page-intro">
        <div>
          <span class="pill"><i class="ri-price-tag-3-line"></i> Deals</span>
          <h1 class="page-title">Flash Deals And Limited-Time Premium Offers</h1>
          <p>High-value pricing across curated electronics, updated with strong discounts and standout ratings.</p>
        </div>
        <div class="highlight-banner">
          <div class="metric"><strong>${deals.length}</strong><span>Deal products</span></div>
          <div class="metric"><strong>Up to 20%</strong><span>Built-in savings</span></div>
          <div class="metric"><strong>Fast</strong><span>Saved cart checkout</span></div>
        </div>
      </div>
    </section>
    <section class="section-block">
      <div class="product-grid">
        ${deals.map((product) => renderProductCard(product, getWishlist())).join('')}
      </div>
    </section>
  `;
};

const bindAdminPanel = async () => {
  const session = getSession();
  try {
    const orders = (await api.getAllOrders(session)).orders || [];
    const ordersRoot = document.querySelector('#admin-orders');
    if (ordersRoot) {
      ordersRoot.innerHTML = orders.length
        ? orders
            .map(
              (order) => `
                <div class="review-card">
                  <div class="admin-order-line">
                    <div>
                      <strong>${order.order_number || order.id}</strong>
                      <div class="helper">${new Date(order.created_at || Date.now()).toLocaleString()}</div>
                    </div>
                    <select data-order-status="${order.id}">
                      ${['Processing', 'Packed', 'Shipped', 'Delivered']
                        .map(
                          (status) => `
                            <option value="${status}" ${order.status === status ? 'selected' : ''}>${status}</option>
                          `
                        )
                        .join('')}
                    </select>
                  </div>
                </div>
              `
            )
            .join('')
        : '<p class="helper">No orders to manage yet.</p>';
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
};

const readProductForm = (form) => {
  const formData = new FormData(form);
  const specs = String(formData.get('specifications') || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((accumulator, line) => {
      const [key, ...rest] = line.split(':');
      if (!key || !rest.length) {
        return accumulator;
      }
      accumulator[key.trim()] = rest.join(':').trim();
      return accumulator;
    }, {});

  const palette = String(formData.get('palette') || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return {
    name: String(formData.get('name')),
    brand: String(formData.get('brand')),
    category: String(formData.get('category')).toLowerCase().replace(/\s+/g, '-'),
    price: Number(formData.get('price')),
    oldPrice: Number(formData.get('oldPrice')),
    stock: Number(formData.get('stock')),
    badge: String(formData.get('badge')),
    shortDescription: String(formData.get('shortDescription')),
    description: String(formData.get('description')),
    delivery: 'Free delivery in 2-4 days',
    tags: String(formData.get('tags') || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    specifications: specs,
    reviews: [],
    reviewCount: 0,
    rating: 4.6,
    visual: {
      palette: palette.length ? palette : ['#0f172a', '#2563eb', '#14b8a6'],
      accent: '#f8fafc'
    },
    featured: formData.get('featured') === 'on',
    trending: formData.get('trending') === 'on',
    flashSale: formData.get('flashSale') === 'on',
    bestSeller: formData.get('bestSeller') === 'on',
    deal: formData.get('deal') === 'on'
  };
};

const fillProductForm = (product) => {
  const form = document.querySelector('#admin-product-form');
  if (!form || !product) {
    return;
  }

  form.elements.namedItem('name').value = product.name;
  form.elements.namedItem('brand').value = product.brand;
  form.elements.namedItem('category').value = product.category;
  form.elements.namedItem('badge').value = product.badge;
  form.elements.namedItem('price').value = product.price;
  form.elements.namedItem('oldPrice').value = product.oldPrice || product.price;
  form.elements.namedItem('stock').value = product.stock || 0;
  form.elements.namedItem('tags').value = (product.tags || []).join(', ');
  form.elements.namedItem('shortDescription').value = product.shortDescription || '';
  form.elements.namedItem('description').value = product.description || '';
  form.elements.namedItem('specifications').value = Object.entries(product.specifications || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
  form.elements.namedItem('palette').value = (product.visual?.palette || []).join(', ');
  form.elements.namedItem('featured').checked = Boolean(product.featured);
  form.elements.namedItem('trending').checked = Boolean(product.trending);
  form.elements.namedItem('flashSale').checked = Boolean(product.flashSale);
  form.elements.namedItem('bestSeller').checked = Boolean(product.bestSeller);
  form.elements.namedItem('deal').checked = Boolean(product.deal);
};

const handleAuthSuccess = async (result) => {
  if (!result.session) {
    showToast('Account created. Please verify your email or log in to continue.');
    window.location.href = '/pages/login.html';
    return;
  }

  setSession({
    ...result.session,
    user: result.profile
  });
  await syncCustomerState();
  showToast('You are signed in.');
  const redirect = new URLSearchParams(window.location.search).get('redirect');
  window.location.href = redirect?.startsWith('/') ? redirect : '/pages/profile.html';
};

const handleCheckoutSubmit = async (form) => {
  const summary = createSummary(app.products, getCart());
  const formData = new FormData(form);
  const shippingAddress = {
    fullName: formData.get('fullName'),
    phone: formData.get('phone'),
    email: formData.get('email'),
    address: formData.get('address')
  };
  const items = summary.lines.map((line) => ({
    product_id: line.product.id,
    name: line.product.name,
    quantity: line.quantity,
    price: line.product.price,
    total: line.total
  }));
  const payload = {
    shipping_address: shippingAddress,
    payment_method: formData.get('paymentMethod'),
    items,
    totals: summary
  };

  try {
    const order = (await api.createOrder(payload, getSession())).order;
    saveGuestOrder(order);
    clearCart();
    if (getSession()?.access_token) {
      await api.syncCart([], getSession());
    }
    showToast('Order placed successfully.');
    window.location.href = '/pages/orders.html';
  } catch (error) {
    showToast(error.message, 'error');
  }
};

const bindGlobalEvents = () => {
  document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (form.matches('[data-search-form]')) {
      event.preventDefault();
      navigateToShopSearch(new FormData(form).get('search'));
    }

    if (form.matches('[data-newsletter-form]')) {
      event.preventDefault();
      form.reset();
      showToast('You are subscribed for launches and deal drops.');
    }

    if (form.matches('#login-form')) {
      event.preventDefault();
      const formData = new FormData(form);
      try {
        const result = await api.login({
          email: formData.get('email'),
          password: formData.get('password')
        });
        await handleAuthSuccess(result);
      } catch (error) {
        showToast(error.message, 'error');
      }
    }

    if (form.matches('#signup-form')) {
      event.preventDefault();
      const formData = new FormData(form);
      try {
        const result = await api.signup({
          fullName: formData.get('fullName'),
          email: formData.get('email'),
          password: formData.get('password')
        });
        await handleAuthSuccess(result);
      } catch (error) {
        showToast(error.message, 'error');
      }
    }

    if (form.matches('#contact-form')) {
      event.preventDefault();
      form.reset();
      showToast('Your message has been queued for the support team.');
    }

    if (form.matches('#profile-form')) {
      event.preventDefault();
      try {
        const formData = new FormData(form);
        const response = await api.updateProfile(
          {
            full_name: formData.get('full_name'),
            phone: formData.get('phone'),
            address: formData.get('address')
          },
          getSession()
        );
        setSession({
          ...getSession(),
          user: {
            ...getSession().user,
            ...response.profile
          }
        });
        showToast('Profile updated.');
      } catch (error) {
        showToast(error.message, 'error');
      }
    }

    if (form.matches('#checkout-form')) {
      event.preventDefault();
      await handleCheckoutSubmit(form);
    }

    if (form.matches('#admin-product-form')) {
      event.preventDefault();
      try {
        const payload = readProductForm(form);
        if (app.editingProductId) {
          await api.updateProduct(app.editingProductId, payload, getSession());
          showToast('Product updated.');
        } else {
          await api.createProduct(payload, getSession());
          showToast('Product added.');
        }
        app.editingProductId = null;
        form.reset();
        await hydrateCatalog();
        await renderCurrentPage();
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.matches('[data-search-form] input[name="search"]')) {
      const form = event.target.closest('[data-search-form]');
      renderSearchSuggestions(event.target, form.querySelector('[data-search-suggestions]'));
    }
  });

  document.addEventListener('click', async (event) => {
    const addButton = event.target.closest('[data-add-to-cart]');
    if (addButton) {
      const productId = addButton.dataset.addToCart;
      const qtySource = addButton.dataset.qtySource;
      const quantity = qtySource ? Number(document.querySelector(`#${qtySource}`)?.textContent || 1) : 1;
      addCartItem(productId, quantity);
      if (getSession()?.access_token) {
        await api.syncCart(getCart(), getSession()).catch(() => null);
      }
      showToast('Added to cart.');
      if (window.location.pathname.includes('/product.html') && addButton.dataset.qtySource) {
        return;
      }
    }

    const buyNowButton = event.target.closest('[data-buy-now]');
    if (buyNowButton) {
      const productId = buyNowButton.dataset.buyNow;
      const qtySource = buyNowButton.dataset.qtySource;
      const quantity = qtySource ? Number(document.querySelector(`#${qtySource}`)?.textContent || 1) : 1;
      addCartItem(productId, quantity);
      if (getSession()?.access_token) {
        await api.syncCart(getCart(), getSession()).catch(() => null);
      }
      window.location.href = '/pages/checkout.html';
    }

    const wishlistButton = event.target.closest('[data-toggle-wishlist]');
    if (wishlistButton) {
      const productId = wishlistButton.dataset.toggleWishlist;
      const active = toggleWishlistItem(productId);
      if (getSession()?.access_token) {
        await api.syncWishlist(getWishlist(), getSession()).catch(() => null);
      }
      showToast(active ? 'Saved to wishlist.' : 'Removed from wishlist.');
      await renderCurrentPage();
      return;
    }

    const removeCartButton = event.target.closest('[data-remove-cart]');
    if (removeCartButton) {
      removeCartItem(removeCartButton.dataset.removeCart);
      if (getSession()?.access_token) {
        await api.syncCart(getCart(), getSession()).catch(() => null);
      }
      await renderCurrentPage();
      return;
    }

    const updateCartButton = event.target.closest('[data-update-cart]');
    if (updateCartButton) {
      const productId = updateCartButton.dataset.updateCart;
      const item = getCart().find((entry) => entry.product_id === productId);
      if (!item) return;
      const nextQuantity = item.quantity + Number(updateCartButton.dataset.qtyDelta);
      if (nextQuantity <= 0) {
        removeCartItem(productId);
      } else {
        updateCartQuantity(productId, nextQuantity);
      }
      if (getSession()?.access_token) {
        await api.syncCart(getCart(), getSession()).catch(() => null);
      }
      await renderCurrentPage();
      return;
    }

    const faqToggle = event.target.closest('[data-faq-toggle]');
    if (faqToggle) {
      faqToggle.closest('.faq-item').classList.toggle('active');
    }

    const toggleButton = event.target.closest('[data-mobile-toggle]');
    if (toggleButton) {
      document.querySelector('[data-mobile-panel]')?.classList.toggle('active');
    }

    if (event.target.closest('#logout-button')) {
      clearSession();
      showToast('You are logged out.');
      window.location.href = '/pages/login.html';
    }

    const editButton = event.target.closest('[data-admin-edit]');
    if (editButton) {
      app.editingProductId = editButton.dataset.adminEdit;
      fillProductForm(app.products.find((product) => product.id === app.editingProductId));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const deleteButton = event.target.closest('[data-admin-delete]');
    if (deleteButton) {
      try {
        await api.deleteProduct(deleteButton.dataset.adminDelete, getSession());
        showToast('Product deleted.');
        await hydrateCatalog();
        await renderCurrentPage();
      } catch (error) {
        showToast(error.message, 'error');
      }
    }

    if (event.target.closest('#admin-reset')) {
      app.editingProductId = null;
      document.querySelector('#admin-product-form')?.reset();
    }
  });

  document.addEventListener('change', async (event) => {
    if (event.target.matches('[data-order-status]')) {
      try {
        await api.updateOrderStatus(event.target.dataset.orderStatus, event.target.value, getSession());
        showToast('Order status updated.');
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  });

  window.addEventListener('click', (event) => {
    document.querySelectorAll('[data-search-suggestions]').forEach((container) => {
      if (!container.parentElement.contains(event.target)) {
        container.classList.remove('active');
      }
    });
  });

  window.addEventListener('electromart:statechange', updateBadges);
};

const initHeroSlider = () => {
  if (window.Swiper && document.querySelector('.hero-swiper')) {
    new window.Swiper('.hero-swiper', {
      loop: true,
      autoplay: {
        delay: 4200
      },
      pagination: {
        el: '.swiper-pagination',
        clickable: true
      }
    });
  }
};

const hydrateCatalog = async () => {
  try {
    const [productsResponse, categoriesResponse, healthResponse] = await Promise.all([
      api.getProducts(),
      api.getCategories(),
      api.health()
    ]);
    app.products = productsResponse.products?.length ? productsResponse.products : fallbackProducts;
    app.categories = categoriesResponse.categories?.length ? categoriesResponse.categories : fallbackCategories;
    app.health = healthResponse || {
      name: 'ElectroMart Mock API',
      status: 'ok',
      supabase: 'client-demo'
    };
  } catch (_error) {
    app.products = fallbackProducts;
    app.categories = fallbackCategories;
    app.health = {
      name: 'ElectroMart Mock API',
      status: 'ok',
      supabase: 'client-demo'
    };
  }
};

const hydrateSession = async () => {
  const session = getSession();
  if (!session?.access_token) {
    return;
  }

  try {
    const response = await api.getSession(session);
    setSession({
      ...session,
      user: response.profile
    });
    await syncCustomerState();
  } catch (_error) {
    clearSession();
  }
};

const renderCurrentPage = async () => {
  updateBadges();

  switch (app.page) {
    case 'home':
      renderHome();
      initHeroSlider();
      break;
    case 'shop':
      renderShop();
      break;
    case 'product':
      renderProduct();
      break;
    case 'cart':
      renderCart();
      break;
    case 'wishlist':
      renderWishlist();
      break;
    case 'checkout':
      renderCheckout();
      break;
    case 'orders':
      await renderOrders();
      break;
    case 'login':
      renderAuthPage('login');
      break;
    case 'signup':
      renderAuthPage('signup');
      break;
    case 'profile':
      await renderProfile();
      break;
    case 'about':
      renderAbout();
      break;
    case 'contact':
      renderContact();
      break;
    case 'faq':
      renderFaq();
      break;
    case 'category':
      renderCategory();
      break;
    case 'deals':
      renderDeals();
      break;
    default:
      renderHome();
      initHeroSlider();
      break;
  }
};

const boot = async () => {
  try {
    loadShell();
    bindGlobalEvents();
    updateBadges();
    await renderCurrentPage();
    await hydrateCatalog();
    await renderCurrentPage();
    hydrateSession()
      .then(() => renderCurrentPage())
      .catch(() => null);
    updateBadges();
  } catch (error) {
    pageRoot.innerHTML = renderEmptyState('ri-error-warning-line', 'Unable to load ElectroMart', error.message, 'Reload', window.location.pathname);
  }
};

boot();
