const STORAGE_KEYS = {
  cart: 'electromart_cart',
  wishlist: 'electromart_wishlist',
  session: 'electromart_session',
  guestOrders: 'electromart_guest_orders'
};

const read = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_error) {
    return fallback;
  }
};

const write = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const state = {
  cart: read(STORAGE_KEYS.cart, []),
  wishlist: read(STORAGE_KEYS.wishlist, []),
  session: read(STORAGE_KEYS.session, null),
  guestOrders: read(STORAGE_KEYS.guestOrders, [])
};

const emit = () => {
  window.dispatchEvent(
    new CustomEvent('electromart:statechange', {
      detail: getState()
    })
  );
};

export const getState = () => JSON.parse(JSON.stringify(state));

export const setSession = (session) => {
  state.session = session;
  write(STORAGE_KEYS.session, session);
  emit();
};

export const clearSession = () => {
  state.session = null;
  write(STORAGE_KEYS.session, null);
  emit();
};

export const setCart = (cart) => {
  state.cart = cart;
  write(STORAGE_KEYS.cart, cart);
  emit();
};

export const setWishlist = (wishlist) => {
  state.wishlist = wishlist;
  write(STORAGE_KEYS.wishlist, wishlist);
  emit();
};

export const addCartItem = (productId, quantity = 1) => {
  const existing = state.cart.find((item) => item.product_id === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    state.cart.push({ product_id: productId, quantity });
  }
  write(STORAGE_KEYS.cart, state.cart);
  emit();
};

export const updateCartQuantity = (productId, quantity) => {
  state.cart = state.cart
    .map((item) =>
      item.product_id === productId
        ? {
            ...item,
            quantity: Math.max(1, quantity)
          }
        : item
    )
    .filter((item) => item.quantity > 0);
  write(STORAGE_KEYS.cart, state.cart);
  emit();
};

export const removeCartItem = (productId) => {
  state.cart = state.cart.filter((item) => item.product_id !== productId);
  write(STORAGE_KEYS.cart, state.cart);
  emit();
};

export const toggleWishlistItem = (productId) => {
  const exists = state.wishlist.includes(productId);
  state.wishlist = exists
    ? state.wishlist.filter((id) => id !== productId)
    : [...state.wishlist, productId];
  write(STORAGE_KEYS.wishlist, state.wishlist);
  emit();
  return !exists;
};

export const saveGuestOrder = (order) => {
  state.guestOrders = [order, ...state.guestOrders];
  write(STORAGE_KEYS.guestOrders, state.guestOrders);
  emit();
};

export const clearCart = () => {
  state.cart = [];
  write(STORAGE_KEYS.cart, []);
  emit();
};
