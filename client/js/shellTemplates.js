export const navbarTemplate = `
<header class="site-header">
  <div class="announcement-bar">
    <p>Premium electronics, express delivery, curated deals every day.</p>
    <div class="announcement-links">
      <a href="/pages/deals.html">Mega Deals</a>
      <a href="/pages/about.html">Why ElectroMart</a>
      <a href="/pages/contact.html">24/7 Support</a>
    </div>
  </div>
  <div class="nav-shell glass-panel">
    <a href="/" class="brand-lockup" aria-label="ElectroMart Home">
      <img src="/assets/logo-mark.svg" alt="ElectroMart logo" class="brand-mark" />
      <div>
        <span class="brand-eyebrow">PREMIUM ELECTRONICS</span>
        <span class="brand-name">ELECTROMART</span>
      </div>
    </a>

    <form class="search-form" data-search-form>
      <i class="ri-search-line"></i>
      <input type="search" name="search" placeholder="Search flagship phones, creator laptops, smart home devices..." autocomplete="off" />
      <button type="submit" class="btn btn-primary">Search</button>
      <div class="search-suggestions" data-search-suggestions></div>
    </form>

    <div class="nav-actions">
      <a href="/pages/shop.html" class="nav-action desktop-shortcut"><i class="ri-layout-grid-line"></i><span>Shop</span></a>
      <a href="/pages/orders.html" class="nav-action desktop-shortcut"><i class="ri-truck-line"></i><span>Orders</span></a>
      <a href="/pages/wishlist.html" class="nav-action badge-link">
        <i class="ri-heart-3-line"></i>
        <span>Wishlist</span>
        <b data-wishlist-badge>0</b>
      </a>
      <a href="/pages/cart.html" class="nav-action badge-link">
        <i class="ri-shopping-bag-3-line"></i>
        <span>Cart</span>
        <b data-cart-badge>0</b>
      </a>
      <a href="/pages/profile.html" class="nav-action" data-account-link><i class="ri-user-3-line"></i><span>Account</span></a>
      <button class="mobile-nav-toggle" type="button" data-mobile-toggle aria-label="Toggle navigation">
        <i class="ri-menu-4-line"></i>
      </button>
    </div>
  </div>

  <div class="nav-links glass-panel" data-mobile-panel>
    <div class="nav-link-row">
      <a href="/pages/shop.html">Shop All</a>
      <a href="/pages/orders.html">Your Orders</a>
      <a href="/pages/category.html?slug=smartphones">Smartphones</a>
      <a href="/pages/category.html?slug=laptops">Laptops</a>
      <a href="/pages/category.html?slug=audio">Audio</a>
      <a href="/pages/category.html?slug=gaming">Gaming</a>
      <a href="/pages/category.html?slug=wearables">Wearables</a>
      <a href="/pages/category.html?slug=smart-home">Smart Home</a>
      <a href="/pages/deals.html">Flash Sale</a>
      <a href="/pages/faq.html">FAQ</a>
    </div>
  </div>
</header>`;

export const footerTemplate = `
<footer class="site-footer">
  <div class="footer-shell">
    <div class="footer-brand glass-panel">
      <div class="footer-brand-top">
        <img src="/assets/logo-mark.svg" alt="ElectroMart logo" class="brand-mark" />
        <div>
          <span class="brand-eyebrow">PREMIUM MARKETPLACE</span>
          <h3>ELECTROMART</h3>
        </div>
      </div>
      <p>
        ElectroMart is built for people who care about design, performance, and trustworthy buying experiences.
        From flagship devices to pro accessories, every collection is curated for quality.
      </p>
      <form class="footer-newsletter" data-newsletter-form>
        <input type="email" name="email" placeholder="Enter your email for launches and deal drops" required />
        <button class="btn btn-primary" type="submit">Join</button>
      </form>
      <div class="footer-apps">
        <img src="/assets/app-store.svg" alt="Download on the App Store" />
        <img src="/assets/play-store.svg" alt="Get it on Google Play" />
      </div>
    </div>

    <div class="footer-columns">
      <div>
        <h4>About</h4>
        <a href="/pages/about.html">Our Story</a>
        <a href="/pages/contact.html">Contact</a>
        <a href="/pages/faq.html">FAQ</a>
        <a href="/pages/profile.html">Account</a>
      </div>
      <div>
        <h4>Customer Support</h4>
        <a href="/pages/orders.html">Track Orders</a>
        <a href="/pages/cart.html">Cart</a>
        <a href="/pages/wishlist.html">Wishlist</a>
        <a href="/pages/checkout.html">Checkout</a>
      </div>
      <div>
        <h4>Categories</h4>
        <a href="/pages/category.html?slug=smartphones">Smartphones</a>
        <a href="/pages/category.html?slug=laptops">Laptops</a>
        <a href="/pages/category.html?slug=audio">Audio</a>
        <a href="/pages/category.html?slug=gaming">Gaming</a>
      </div>
      <div>
        <h4>Follow</h4>
        <a href="#"><i class="ri-instagram-line"></i> Instagram</a>
        <a href="#"><i class="ri-twitter-x-line"></i> X</a>
        <a href="#"><i class="ri-linkedin-box-line"></i> LinkedIn</a>
        <a href="#"><i class="ri-youtube-line"></i> YouTube</a>
      </div>
    </div>
  </div>

  <div class="footer-meta">
    <div>
      <span>Secure payments with cards, EMI, UPI, and wallets.</span>
      <img src="/assets/payments.svg" alt="Payment methods" class="payment-strip" />
    </div>
    <div class="footer-policies">
      <a href="/pages/faq.html">Returns Policy</a>
      <a href="/pages/contact.html">Privacy</a>
      <a href="/pages/about.html">Terms</a>
      <span>© 2026 ElectroMart. All rights reserved.</span>
    </div>
  </div>
</footer>`;
