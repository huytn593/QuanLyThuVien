/**
 * cartManager – shopping cart for QLTV
 * Uses toast notifications instead of alert/confirm dialogs
 */
const cartManager = {
  cart: [],
  STORAGE_KEY: 'library_cart',

  init() {
    this.cart = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
    this.updateTopbarBadge();
  },

  save() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.cart));
    this.updateTopbarBadge();
    // Refresh inline cart view if open
    if (typeof renderTopbarCart === 'function') renderTopbarCart();
  },

  add(book) {
    if (this.cart.find(item => item.id === book.id)) {
      if (typeof toast !== 'undefined') toast.warning('Sách này đã có trong giỏ hàng!');
      return;
    }
    this.cart.push(book);
    this.save();
    if (typeof toast !== 'undefined') {
      toast.success(`Đã thêm "${book.title}" vào giỏ hàng!`);
    }
  },

  remove(bookId) {
    this.cart = this.cart.filter(item => item.id !== bookId);
    this.save();
  },

  clear() {
    this.cart = [];
    this.save();
  },

  updateTopbarBadge() {
    // Update topbar cart badge dot visibility
    const btn = document.querySelector('[data-dropdown="cartDropdown"]');
    if (!btn) return;
    const existing = btn.querySelector('.topbar-badge');
    if (this.cart.length > 0 && !existing) {
      const badge = document.createElement('span');
      badge.className = 'topbar-badge';
      btn.appendChild(badge);
    } else if (this.cart.length === 0 && existing) {
      existing.remove();
    }
  },

  async checkout() {
    if (this.cart.length === 0) {
      if (typeof toast !== 'undefined') toast.warning('Giỏ hàng đang trống!');
      return;
    }

    const bookIds = this.cart.map(b => b.id);
    const total = this.cart.reduce((s, b) => s + (b.is_new ? Number(b.rental_fee) : 0), 0);

    // Close dropdown if open
    const drop = document.getElementById('cartDropdown');
    if (drop) drop.classList.add('d-none');

    try {
      if (typeof toast !== 'undefined') toast.info('Đang xử lý thanh toán...');
      const res = await api.request('/borrow/checkout', 'POST', { bookIds });
      this.clear();

      if (res.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else {
        if (typeof toast !== 'undefined') toast.success(res.message || 'Mượn sách thành công!');
        setTimeout(() => window.location.href = 'borrow.html', 1500);
      }
    } catch (error) {
      if (typeof toast !== 'undefined') toast.error('Thanh toán thất bại: ' + error.message);
    }
  }
};
