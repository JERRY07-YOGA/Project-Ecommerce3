export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value || 0);

export const titleCase = (value = '') =>
  value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const renderStars = (rating) => {
  const fullStars = Math.round(rating);
  return `
    <span class="stars">
      ${Array.from({ length: 5 }, (_, index) =>
        `<i class="${index < fullStars ? 'ri-star-fill' : 'ri-star-line'}"></i>`
      ).join('')}
    </span>
  `;
};

const svgToDataUri = (svg) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;

export const buildProductArt = (product, variant = 0) => {
  const uploadedImages = product.visual?.images || product.images || [];
  if (uploadedImages.length) {
    return uploadedImages[Math.min(variant, uploadedImages.length - 1)];
  }
  const [a, b, c] = product.visual?.palette || ['#0f172a', '#2563eb', '#14b8a6'];
  const accent = product.visual?.accent || '#f8fafc';
  const label = product.name.slice(0, 22).toUpperCase();
  const badge = product.badge || product.brand;
  const angle = 35 + variant * 8;
  const orbitX = 280 + variant * 18;
  const orbitY = 84 + variant * 10;
  const svg = `
  <svg width="720" height="720" viewBox="0 0 720 720" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="720" height="720" rx="56" fill="url(#bg)"/>
    <circle cx="${orbitX}" cy="${orbitY}" r="150" fill="${accent}" fill-opacity="0.12"/>
    <circle cx="580" cy="580" r="170" fill="${c}" fill-opacity="0.14"/>
    <rect x="130" y="100" width="460" height="520" rx="48" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)"/>
    <rect x="170" y="142" width="380" height="210" rx="32" fill="rgba(255,255,255,0.08)"/>
    <rect x="192" y="412" width="336" height="26" rx="13" fill="rgba(255,255,255,0.08)"/>
    <rect x="192" y="456" width="240" height="22" rx="11" fill="rgba(255,255,255,0.06)"/>
    <rect x="192" y="516" width="170" height="54" rx="20" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)"/>
    <path d="M210 302C250 222 326 178 388 178C482 178 530 234 530 302C530 390 452 430 378 430C286 430 242 388 210 302Z" fill="url(#glow)"/>
    <text x="192" y="215" fill="${accent}" font-family="Arial, sans-serif" font-size="26" font-weight="700">${badge}</text>
    <text x="192" y="266" fill="${accent}" font-family="Arial, sans-serif" font-size="34" font-weight="700">${label}</text>
    <text x="214" y="552" fill="${accent}" font-family="Arial, sans-serif" font-size="18" font-weight="700">ELECTROMART</text>
    <defs>
      <linearGradient id="bg" x1="72" y1="40" x2="648" y2="720" gradientUnits="userSpaceOnUse" gradientTransform="rotate(${angle} 360 360)">
        <stop stop-color="${a}"/>
        <stop offset="0.52" stop-color="${b}"/>
        <stop offset="1" stop-color="${c}"/>
      </linearGradient>
      <linearGradient id="glow" x1="240" y1="198" x2="510" y2="420" gradientUnits="userSpaceOnUse">
        <stop stop-color="${accent}" stop-opacity="0.95"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0.1"/>
      </linearGradient>
    </defs>
  </svg>`;

  return svgToDataUri(svg);
};

export const renderProductCard = (product, wishlist = []) => `
  <article class="product-card">
    <a href="/pages/product.html?slug=${product.slug}" class="product-card-art" data-product-link="${product.slug}">
      <img src="${buildProductArt(product)}" alt="${product.name}" loading="lazy" />
    </a>
    <div class="product-card-head">
      <span class="product-badge">${product.badge || 'Featured'}</span>
      <button class="wishlist-btn ${wishlist.includes(product.id) ? 'active' : ''}" data-toggle-wishlist="${product.id}" type="button" aria-label="Toggle wishlist">
        <i class="${wishlist.includes(product.id) ? 'ri-heart-3-fill' : 'ri-heart-3-line'}"></i>
      </button>
    </div>
    <h3><a href="/pages/product.html?slug=${product.slug}" data-product-link="${product.slug}">${product.name}</a></h3>
    <div class="rating-row">
      ${renderStars(product.rating)}
      <span>${product.rating.toFixed(1)} · ${product.reviewCount} reviews</span>
    </div>
    <p class="product-meta">${product.shortDescription}</p>
    <div class="price-row">
      <strong>${formatCurrency(product.price)}</strong>
      <s>${formatCurrency(product.oldPrice || product.price)}</s>
    </div>
    <div class="product-card-actions">
      <button class="btn btn-primary" type="button" data-add-to-cart="${product.id}">
        <i class="ri-shopping-cart-2-line"></i>
        Add to Cart
      </button>
      <a class="btn btn-secondary" href="/pages/product.html?slug=${product.slug}">
        <i class="ri-arrow-right-up-line"></i>
        View
      </a>
    </div>
  </article>
`;

export const renderEmptyState = (icon, title, copy, ctaLabel, ctaHref) => `
  <div class="empty-state">
    <i class="${icon}"></i>
    <h2>${title}</h2>
    <p>${copy}</p>
    ${ctaLabel && ctaHref ? `<a class="btn btn-primary" href="${ctaHref}">${ctaLabel}</a>` : ''}
  </div>
`;

export const createSummary = (products, cart) => {
  const lines = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.product_id);
    if (!product) {
      return null;
    }

    const total = product.price * item.quantity;
    return {
      product,
      quantity: item.quantity,
      total
    };
  }).filter(Boolean);

  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const shipping = subtotal > 49999 ? 0 : subtotal > 0 ? 499 : 0;
  const discount = Math.round(subtotal * 0.06);
  const grandTotal = Math.max(0, subtotal + shipping - discount);

  return {
    lines,
    subtotal,
    shipping,
    discount,
    grandTotal,
    quantity: lines.reduce((sum, line) => sum + line.quantity, 0)
  };
};
