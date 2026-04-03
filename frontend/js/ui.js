/**
 * QLTV – Shared Components & Utilities
 * Toast notifications, sidebar toggle, dropdown
 */

// ── Toast Notifications ─────────────────────────────────────────
const toast = {
  container: null,

  init() {
    if (!document.getElementById('toastContainer')) {
      const el = document.createElement('div');
      el.id = 'toastContainer';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    this.container = document.getElementById('toastContainer');
  },

  show(message, type = 'info', duration = 3500) {
    if (!this.container) this.init();
    const icons = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
    const el = document.createElement('div');
    el.className = `toast-msg ${type}`;
    el.innerHTML = `<i class="bi ${icons[type] || icons.info}"></i><span>${message}</span>`;
    this.container.appendChild(el);
    setTimeout(() => {
      el.style.animation = 'slideOut .3s ease forwards';
      setTimeout(() => el.remove(), 300);
    }, duration);
  },

  success(msg, d) { this.show(msg, 'success', d); },
  error(msg, d)   { this.show(msg, 'error', d); },
  warning(msg, d) { this.show(msg, 'warning', d); },
  info(msg, d)    { this.show(msg, 'info', d); }
};

// ── Sidebar Toggle ──────────────────────────────────────────────
function initSidebarToggle() {
  const toggle    = document.getElementById('sidebarToggle');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebarOverlay');

  if (!toggle || !sidebar) return;

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay && overlay.classList.toggle('open');
  });

  overlay && overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
  });
}

// ── Dropdown Toggle ─────────────────────────────────────────────
function initDropdowns() {
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-dropdown]');
    const allMenus = document.querySelectorAll('.dropdown-menu-custom');

    if (trigger) {
      e.stopPropagation();
      const menuId = trigger.getAttribute('data-dropdown');
      const menu = document.getElementById(menuId);
      // Close all others first
      allMenus.forEach(m => { if (m.id !== menuId) m.classList.add('d-none'); });
      // Toggle this one
      if (menu) menu.classList.toggle('d-none');
      // Refresh cart content when opening
      if (menuId === 'cartDropdown' && menu && !menu.classList.contains('d-none')) {
        renderTopbarCart();
      }
    } else {
      // Click outside: close all
      allMenus.forEach(m => m.classList.add('d-none'));
    }
  });
}

// ── Render Sidebar ──────────────────────────────────────────────
function renderSidebar() {
  const user = typeof auth !== 'undefined' ? auth.getUser() : null;
  if (!user) return;

  const roleLabel = user.role === 'admin' ? 'Quản trị viên' : 'Người dùng';
  const avatarLetter = (user.name || user.email || 'U')[0].toUpperCase();
  const currentPath = window.location.pathname;

  const adminNav = user.role === 'admin' ? `
    <div class="nav-section-label">Quản trị</div>
    <a href="dashboard.html" class="nav-item ${currentPath.includes('dashboard') ? 'active' : ''}">
      <i class="bi bi-grid-1x2"></i> Bảng điều khiển
    </a>
    <a href="addBook.html" class="nav-item ${currentPath.includes('addBook') ? 'active' : ''}">
      <i class="bi bi-plus-circle"></i> Thêm Sách
    </a>
  ` : '';

  const html = `
    <div class="sidebar-brand">
      <div class="brand-icon"><i class="bi bi-book-half"></i></div>
      <div>
        <div class="brand-text">QLTV</div>
        <div class="brand-sub">Thư viện số</div>
      </div>
    </div>

    <nav class="sidebar-nav">
      <div class="nav-section-label">Chính</div>
      <a href="books.html" class="nav-item ${currentPath.includes('books') ? 'active' : ''}">
        <i class="bi bi-journal-text"></i> Kho Sách
      </a>
      <a href="borrow.html" class="nav-item ${currentPath.includes('borrow') ? 'active' : ''}">
        <i class="bi bi-clock-history"></i> ${user.role === 'admin' ? 'Quản lý Mượn Trả' : 'Lịch sử Mượn'}
        <span class="nav-badge" id="activeBorrowCount" style="display:none;"></span>
      </a>
      ${adminNav}
    </nav>

    <div class="sidebar-footer">
      <div style="position:relative;">
        <div class="sidebar-user" data-dropdown="userDropdown" id="sidebarUserBtn">
          <div class="user-avatar">${avatarLetter}</div>
          <div class="user-info">
            <div class="user-name">${roleLabel}</div>
            <div class="user-role">${user.email}</div>
          </div>
          <i class="bi bi-chevron-up" style="color:var(--gray-400);margin-left:auto;font-size:11px;"></i>
        </div>
        <div class="dropdown-menu-custom d-none" id="userDropdown" style="bottom:100%;top:auto;margin-bottom:6px;min-width:210px;">
          <a href="profile.html" class="dropdown-item-custom"><i class="bi bi-person"></i> Hồ sơ cá nhân</a>
          <div class="dropdown-divider"></div>
          <a onclick="auth.logout()" class="dropdown-item-custom danger" style="cursor:pointer;"><i class="bi bi-box-arrow-right"></i> Đăng xuất</a>
        </div>
      </div>
    </div>
  `;

  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.innerHTML = html;

  // Load active borrow count badge
  if (typeof api !== 'undefined') {
    api.request('/borrow/history').then(res => {
      const active = (res.data || []).filter(r => r.status === 'borrowed').length;
      const badge = document.getElementById('activeBorrowCount');
      if (badge && active > 0) {
        badge.textContent = active;
        badge.style.display = 'flex';
      }
    }).catch(() => {});
  }
}

// ── Render Topbar ───────────────────────────────────────────────
function renderTopbar(title, subtitle) {
  const cartCount = JSON.parse(localStorage.getItem('library_cart') || '[]').length;
  const user = typeof auth !== 'undefined' ? auth.getUser() : null;
  const isAdmin = user && user.role === 'admin';

  const cartHtml = isAdmin ? '' : `
      <div style="position:relative;">
        <button class="topbar-icon-btn" data-dropdown="cartDropdown" title="Giỏ hàng">
          <i class="bi bi-cart3"></i>
          ${cartCount > 0 ? '<span class="topbar-badge"></span>' : ''}
        </button>
        <div class="dropdown-menu-custom d-none" id="cartDropdown" style="min-width:300px;">
          <div id="topbarCartContent" style="padding:8px 0;"></div>
        </div>
      </div>
  `;

  const html = `
    <button class="sidebar-toggle" id="sidebarToggle"><i class="bi bi-list"></i></button>
    <div>
      <div class="topbar-title">${title || 'QLTV'}</div>
      ${subtitle ? `<div class="text-sm text-muted">${subtitle}</div>` : ''}
    </div>
    <div class="topbar-actions" style="margin-left:auto;">
      ${cartHtml}
      <button class="topbar-icon-btn" onclick="window.location.href='profile.html'" title="Hồ sơ">
        <i class="bi bi-person"></i>
      </button>
    </div>
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
  `;

  const topbar = document.getElementById('topbar');
  if (topbar) {
    topbar.innerHTML = html;
    renderTopbarCart();
  }
}

function renderTopbarCart() {
  const container = document.getElementById('topbarCartContent');
  if (!container) return;
  const cart = JSON.parse(localStorage.getItem('library_cart') || '[]');

  if (cart.length === 0) {
    container.innerHTML = `<div style="padding:16px;text-align:center;color:var(--gray-400)"><i class="bi bi-cart" style="font-size:28px;display:block;margin-bottom:8px;"></i>Giỏ hàng trống</div>`;
    return;
  }

  const total = cart.reduce((s, b) => s + (b.is_new ? Number(b.rental_fee) : 0), 0);
  container.innerHTML = `
    ${cart.map(b => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 16px;">
        <span style="font-size:20px;">${b.is_new ? '📗' : '📘'}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;color:var(--gray-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${b.title}</div>
          <div style="font-size:12px;color:var(--gray-500);">${b.is_new ? Number(b.rental_fee).toLocaleString('vi-VN') + 'đ' : 'Miễn phí'}</div>
        </div>
        <button onclick="cartManager.remove('${b.id}');renderTopbarCart();" style="background:none;border:none;color:var(--gray-400);cursor:pointer;font-size:16px;" title="Xóa">×</button>
      </div>
    `).join('')}
    <div style="border-top:1px solid var(--gray-100);padding:10px 16px;display:flex;align-items:center;justify-content:space-between;">
      <span style="font-size:13px;font-weight:700;color:var(--gray-700);">Tổng: <span style="color:var(--danger)">${total.toLocaleString('vi-VN')}đ</span></span>
      <button onclick="typeof cartManager!=='undefined'&&cartManager.checkout()" class="btn-primary-custom btn-sm">Thanh toán</button>
    </div>
  `;
}

// ── Global Init ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  toast.init();

  const user = typeof auth !== 'undefined' ? auth.getUser() : null;
  const path = window.location.pathname;
  const publicPages = ['login.html', 'register.html', 'forgot-password.html', 'payment-result.html'];
  const isPublic = publicPages.some(p => path.includes(p));

  if (!isPublic) {
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    renderSidebar();
    initDropdowns();
    initSidebarToggle();
  }
});
