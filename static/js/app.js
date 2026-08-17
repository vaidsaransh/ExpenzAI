/**
 * Expenz V2 - Core Application & State Management
 * Expensz AI & Fluid Motion Edition
 */

const AppState = {
  activeMonth: '',
  availableMonths: [],
  userWorkspace: localStorage.getItem('expenz_workspace') || 'default',
  currentTheme: localStorage.getItem('expenz_theme') || 'dark',
  summary: null,
  expenses: [],
  categories: [],
  budgets: {},
  activeTab: 'overview',
  searchQuery: '',
  categoryFilter: '',
  paymentFilter: '',
  editingExpenseId: null,
  copilotHistory: [],
  stagedStatementTransactions: []
};

const DEFAULT_BUDGETS_MAP = {
  "Food & Dining": 600.0,
  "Housing & Rent": 1500.0,
  "Utilities & Bills": 250.0,
  "Transportation": 300.0,
  "Shopping & Retail": 400.0,
  "Entertainment & Leisure": 250.0,
  "Healthcare & Wellness": 200.0,
  "Education & Learning": 150.0,
  "Personal Care": 150.0,
  "Investments & Savings": 500.0,
  "Refunds & Credits": 0.0,
  "Miscellaneous": 100.0
};

const CATEGORY_ICONS = {
  'Food & Dining': '🍔',
  'Housing & Rent': '🏠',
  'Utilities & Bills': '⚡',
  'Transportation': '🚗',
  'Shopping & Retail': '🛍️',
  'Entertainment & Leisure': '🎬',
  'Healthcare & Wellness': '💊',
  'Education & Learning': '🎓',
  'Personal Care': '✨',
  'Investments & Savings': '📈',
  'Refunds & Credits': '🔄',
  'Miscellaneous': '🏷️'
};

// =========================================================================
// INITIALIZATION
// =========================================================================
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  setupNavigationTabs();
  setupEventListeners();
  setupCommandPalette();
  setupAirDropZone();
  
  // Set default month to current month YYYY-MM
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  AppState.activeMonth = `${yyyy}-${mm}`;
  
  updateWorkspaceBadge();
  await loadInitialData();
});

// =========================================================================
// THEME MANAGEMENT (LIGHT / DARK)
// =========================================================================
function initTheme() {
  const saved = localStorage.getItem('expenz_theme') || 'dark';
  AppState.currentTheme = saved;
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  AppState.currentTheme = AppState.currentTheme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('expenz_theme', AppState.currentTheme);
  document.documentElement.setAttribute('data-theme', AppState.currentTheme);
  updateThemeIcon(AppState.currentTheme);
  renderSpendingChart();
  window.motion.toast(`Switched to ${AppState.currentTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'info', 2000);
}

function updateThemeIcon(theme) {
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  if (sun && moon) {
    if (theme === 'light') {
      sun.style.display = 'block';
      moon.style.display = 'none';
    } else {
      sun.style.display = 'none';
      moon.style.display = 'block';
    }
  }
}

function updateWorkspaceBadge() {
  const badgeEl = document.getElementById('workspaceLabel');
  const avatarEl = document.getElementById('workspaceAvatar');
  if (badgeEl) badgeEl.textContent = AppState.userWorkspace === 'default' ? 'Personal Vault' : AppState.userWorkspace;
  if (avatarEl) avatarEl.textContent = (AppState.userWorkspace[0] || 'P').toUpperCase();
}

async function loadInitialData() {
  window.motion.showIsland('Syncing with Expenz Vault...', 'loading', 1500);
  try {
    await Promise.all([
      fetchCategories(),
      fetchBudgets(),
      fetchSummary(),
      fetchExpenses()
    ]);
    window.motion.showIsland('Ledger up to date', 'success', 2000);
  } catch (err) {
    console.error('Failed to load initial data:', err);
    window.motion.showIsland('Sync Error', 'error', 3000);
  }
}

// =========================================================================
// API CLIENT
// =========================================================================
async function apiCall(endpoint, method = 'GET', body = null, isFormData = false) {
  const headers = {
    'X-User-Id': AppState.userWorkspace
  };
  if (!isFormData && body) {
    headers['Content-Type'] = 'application/json';
  }

  const options = { method, headers };
  if (body) {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  const res = await fetch(endpoint, options);
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

// =========================================================================
// DATA FETCHERS & RENDERERS
// =========================================================================
async function fetchCategories() {
  const res = await apiCall('/api/categories');
  AppState.categories = res.data || [];
  populateCategorySelects();
}

function populateCategorySelects() {
  const expenseCat = document.getElementById('expenseCategory');
  const filterCat = document.getElementById('filterCategory');
  
  if (expenseCat) {
    expenseCat.innerHTML = AppState.categories.map(c => 
      `<option value="${c.name}">${c.name}</option>`
    ).join('');
  }
  if (filterCat) {
    filterCat.innerHTML = `<option value="">All Categories</option>` + 
      AppState.categories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
  }
}

async function fetchBudgets() {
  const res = await apiCall('/api/budgets');
  AppState.budgets = res.data || {};
  renderBudgetRings();
}

async function fetchSummary() {
  const url = `/api/summary?month=${encodeURIComponent(AppState.activeMonth)}`;
  const res = await apiCall(url);
  AppState.summary = res.data || {};
  
  // Sync available months dropdown
  if (AppState.summary.available_months && AppState.summary.available_months.length > 0) {
    AppState.availableMonths = AppState.summary.available_months;
    populateMonthSelect();
  }

  renderSummaryCards();
  renderSpendingChart();
}

function populateMonthSelect() {
  const select = document.getElementById('activeMonthSelect');
  if (!select) return;

  const currentVal = AppState.activeMonth;
  let optionsHtml = `<option value="all" ${currentVal === 'all' ? 'selected' : ''}>All Time</option>`;

  AppState.availableMonths.forEach(m => {
    const isSelected = (m.value === currentVal) ? 'selected' : '';
    optionsHtml += `<option value="${m.value}" ${isSelected}>${m.label}</option>`;
  });

  select.innerHTML = optionsHtml;
}

async function fetchExpenses() {
  let url = `/api/expenses?month=${encodeURIComponent(AppState.activeMonth)}&limit=100`;
  if (AppState.categoryFilter) url += `&category=${encodeURIComponent(AppState.categoryFilter)}`;
  if (AppState.paymentFilter) url += `&payment_method=${encodeURIComponent(AppState.paymentFilter)}`;
  if (AppState.searchQuery) url += `&search=${encodeURIComponent(AppState.searchQuery)}`;

  const res = await apiCall(url);
  AppState.expenses = res.data || [];
  renderTransactionsList();
}

// =========================================================================
// UI RENDERERS
// =========================================================================
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(amount || 0);
}

function renderSummaryCards() {
  const s = AppState.summary || {};
  const isAllTime = (AppState.activeMonth === 'all');
  const totalSpent = isAllTime ? (s.total_all_time ?? s.current_month_spend ?? 0) : (s.current_month_spend ?? s.total_expenses ?? 0);
  const totalBudget = s.total_monthly_budget ?? s.total_budget ?? 4400;
  const txCount = isAllTime ? (s.total_transactions_count ?? AppState.expenses.length) : (s.current_month_count ?? AppState.expenses.length);
  const dailyAvg = s.daily_avg_spend ?? s.daily_average ?? (totalSpent / 30);
  const usagePct = s.budget_usage_pct ?? (totalBudget > 0 ? (totalSpent / totalBudget * 100).toFixed(1) : 0);
  const topCat = s.top_category ?? 'None';
  const periodLabel = isAllTime ? 'All Time' : (s.active_month_label || 'Selected Month');

  // Hero Apple Card
  const heroBal = document.getElementById('heroBalanceAmount');
  if (heroBal) heroBal.innerHTML = `<span class="card-currency-symbol">$</span>${Math.abs(totalSpent).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const heroLabel = document.getElementById('heroBalanceLabel');
  if (heroLabel) heroLabel.textContent = `Total Outflow (${periodLabel})`;

  const cardBadge = document.getElementById('cardPeriodBadge');
  if (cardBadge) cardBadge.textContent = isAllTime ? '● All Time Vault' : `● ${periodLabel}`;

  const heroBudget = document.getElementById('heroTotalBudget');
  if (heroBudget) heroBudget.textContent = isAllTime ? 'N/A (All-Time)' : formatCurrency(totalBudget);

  const heroTx = document.getElementById('heroTxCount');
  if (heroTx) heroTx.textContent = `${txCount} transactions`;

  // Quick Stat Cards
  const avgDaily = document.getElementById('statAvgDaily');
  if (avgDaily) avgDaily.textContent = formatCurrency(dailyAvg);

  const budgetUsed = document.getElementById('statBudgetUsed');
  if (budgetUsed) budgetUsed.textContent = isAllTime ? '100%' : `${usagePct}%`;

  const topCatEl = document.getElementById('statTopCategory');
  if (topCatEl) topCatEl.textContent = topCat;
}

function renderBudgetRings() {
  const container = document.getElementById('budgetRingsGrid');
  if (!container) return;

  const comparison = (AppState.summary && AppState.summary.budget_comparison) || [];
  
  if (comparison.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-tertiary); padding: 24px;">No budget limits configured.</div>`;
    return;
  }

  container.innerHTML = comparison.map(item => {
    const category = item.category;
    const spent = item.actual || 0;
    const budgetLimit = item.budget || 0;
    const pct = Math.min(100, Math.round(item.usage_pct || 0));
    const isOver = item.is_over || (budgetLimit > 0 && spent > budgetLimit);
    const color = isOver ? 'var(--apple-red)' : pct > 80 ? 'var(--apple-orange)' : 'var(--apple-blue)';
    const circumference = 2 * Math.PI * 24;
    const strokeOffset = circumference - (pct / 100) * circumference;
    const icon = CATEGORY_ICONS[category] || '💸';

    return `
      <div class="budget-ring-card">
        <div class="ring-svg-wrapper">
          <svg class="ring-svg" viewBox="0 0 58 58">
            <circle class="ring-bg" cx="29" cy="29" r="24"></circle>
            <circle class="ring-fill" cx="29" cy="29" r="24" style="stroke: ${color}; stroke-dasharray: ${circumference}; stroke-dashoffset: ${strokeOffset};"></circle>
          </svg>
          <div class="ring-pct-text">${pct}%</div>
        </div>
        <div class="ring-info">
          <div class="ring-category-name">${icon} ${category}</div>
          <div class="ring-spending-line">
            <span>${formatCurrency(spent)}</span>
            <span style="color: var(--text-tertiary);">of ${formatCurrency(budgetLimit)}</span>
          </div>
          <div class="ring-bar-bg">
            <div class="ring-bar-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTransactionsList() {
  const container = document.getElementById('transactionsList');
  const countBadge = document.getElementById('txCountBadge');
  const clearBtn = document.getElementById('clearMonthExpensesBtn');
  const clearText = document.getElementById('clearMonthBtnText');
  if (!container) return;

  if (countBadge) countBadge.textContent = `${AppState.expenses.length} Records`;

  const isAllTime = (AppState.activeMonth === 'all');
  const periodLabel = isAllTime ? 'All Time' : (AppState.summary?.active_month_label || 'Month');
  if (clearText) {
    clearText.textContent = `Clear ${periodLabel} Expenses`;
  }
  if (clearBtn) {
    clearBtn.style.display = AppState.expenses.length > 0 ? 'inline-flex' : 'none';
  }

  if (AppState.expenses.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 48px 20px; color: var(--text-tertiary);">
        <div style="font-size: 32px; margin-bottom: 8px;">💳</div>
        <div style="font-size: 15px; font-weight: 600; color: var(--text-secondary);">No transactions found</div>
        <div style="font-size: 12px; margin-top: 4px;">Log an expense or drop a bank statement to begin.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = AppState.expenses.map(item => {
    const isRefund = (item.category === 'Refunds & Credits') || (item.amount < 0) || (item.description || '').toLowerCase().includes('refund');
    const icon = CATEGORY_ICONS[item.category] || '💸';

    return `
      <div class="transaction-row" data-id="${item.id}">
        <div class="tx-left">
          <div class="tx-icon-pill" style="background: rgba(255, 255, 255, 0.05);">${icon}</div>
          <div class="tx-details">
            <div class="tx-description">${escapeHtml(item.description || 'Expense')}</div>
            <div class="tx-meta">
              <span>${item.date}</span>
              <span class="tx-tag">${item.category}</span>
              <span class="tx-tag" style="background: rgba(10, 132, 255, 0.1); color: var(--apple-blue);">${item.payment_method || 'Card'}</span>
            </div>
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${isRefund ? 'refund' : ''}">
            ${isRefund ? '+' : '-'}${formatCurrency(Math.abs(item.amount))}
          </div>
          <div class="tx-actions">
            <button class="tx-btn" onclick="openEditExpenseModal('${item.id}')" title="Edit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="tx-btn delete" onclick="deleteExpenseItem('${item.id}')" title="Delete">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// INTERACTIVE CANVAS BEZIER SPENDING CHART
// =========================================================================
function renderSpendingChart() {
  const canvas = document.getElementById('spendingChart');
  const tooltip = document.getElementById('chartTooltip');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const padding = { top: 20, right: 20, bottom: 30, left: 40 };

  const s = AppState.summary || {};
  let dailyData = [];
  let labels = [];

  if (s.timeline && s.timeline.values && s.timeline.values.length > 0) {
    dailyData = s.timeline.values;
    labels = s.timeline.labels || [];
  } else {
    dailyData = new Array(30).fill(0);
    labels = Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`);
  }

  const maxVal = Math.max(...dailyData, 50);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const len = dailyData.length;

  const points = dailyData.map((val, idx) => ({
    x: padding.left + (idx / Math.max(1, len - 1)) * chartW,
    y: padding.top + chartH - (val / maxVal) * chartH,
    value: val,
    label: labels[idx] || `Point ${idx + 1}`
  }));

  // Clear Canvas
  ctx.clearRect(0, 0, width, height);

  const isLight = (document.documentElement.getAttribute('data-theme') === 'light');

  // Draw Grid Lines
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (i / 4) * chartH;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  // Draw Smooth Bezier Spline
  if (points.length > 1) {
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    if (isLight) {
      gradient.addColorStop(0, 'rgba(10, 132, 255, 0.22)');
      gradient.addColorStop(1, 'rgba(10, 132, 255, 0.0)');
    } else {
      gradient.addColorStop(0, 'rgba(10, 132, 255, 0.35)');
      gradient.addColorStop(1, 'rgba(10, 132, 255, 0.0)');
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);
    }

    ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
    ctx.lineTo(points[0].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw Main Stroke
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);
    }
    ctx.strokeStyle = '#0A84FF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Mouse Hover Inspection
  canvas.onmousemove = (e) => {
    const cRect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - cRect.left;
    
    let closest = points[0];
    let minDist = Infinity;
    for (const p of points) {
      const dist = Math.abs(p.x - mouseX);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }

    if (closest && tooltip) {
      tooltip.style.left = `${closest.x}px`;
      tooltip.style.top = `${closest.y}px`;
      tooltip.innerHTML = `<strong>${closest.label}:</strong> ${formatCurrency(closest.value)}`;
      tooltip.classList.add('visible');
    }
  };

  // Touch Drag Inspection for Mobile
  const handleTouchInspect = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    const cRect = canvas.getBoundingClientRect();
    const touchX = touch.clientX - cRect.left;
    
    let closest = points[0];
    let minDist = Infinity;
    for (const p of points) {
      const dist = Math.abs(p.x - touchX);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }

    if (closest && tooltip) {
      tooltip.style.left = `${closest.x}px`;
      tooltip.style.top = `${closest.y}px`;
      tooltip.innerHTML = `<strong>${closest.label}:</strong> ${formatCurrency(closest.value)}`;
      tooltip.classList.add('visible');
    }
  };

  canvas.addEventListener('touchstart', handleTouchInspect, { passive: true });
  canvas.addEventListener('touchmove', handleTouchInspect, { passive: true });
  canvas.addEventListener('touchend', () => {
    if (tooltip) {
      setTimeout(() => tooltip.classList.remove('visible'), 1500);
    }
  }, { passive: true });

  canvas.onmouseleave = () => {
    if (tooltip) tooltip.classList.remove('visible');
  };
}

// =========================================================================
// UNIFIED NAVIGATION ROUTER (DESKTOP + MOBILE BOTTOM TAB BAR)
// =========================================================================
function switchView(targetView) {
  if (!targetView) return;
  AppState.activeTab = targetView;

  // 1. Update Desktop Segmented Tabs
  const desktopTabs = document.querySelectorAll('.segment-tab');
  desktopTabs.forEach(tab => {
    if (tab.getAttribute('data-view') === targetView) {
      tab.classList.add('active');
      window.motion.updateSegmentIndicator(tab);
    } else {
      tab.classList.remove('active');
    }
  });

  // 2. Update Mobile Tab Bar Items
  const mobileTabs = document.querySelectorAll('.mobile-tab-item');
  mobileTabs.forEach(tab => {
    if (tab.getAttribute('data-view') === targetView) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  // 3. Switch View Panel
  document.querySelectorAll('.view-panel').forEach(panel => {
    panel.classList.remove('active');
  });
  const activePanel = document.getElementById(`view-${targetView}`);
  if (activePanel) {
    activePanel.classList.add('active');
  }

  // 4. Scroll window to top on mobile view switch
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // 5. Special views handling
  if (targetView === 'overview') {
    setTimeout(renderSpendingChart, 50);
  }
}

function setupNavigationTabs() {
  const tabs = document.querySelectorAll('.segment-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetView = tab.getAttribute('data-view');
      switchView(targetView);
    });
  });

  const mobileTabs = document.querySelectorAll('.mobile-tab-item');
  mobileTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetView = tab.getAttribute('data-view');
      switchView(targetView);
    });
  });

  const activeTab = document.querySelector('.segment-tab.active');
  if (activeTab) {
    setTimeout(() => window.motion.updateSegmentIndicator(activeTab), 50);
  }

  window.addEventListener('resize', () => {
    const currentActive = document.querySelector('.segment-tab.active');
    if (currentActive) window.motion.updateSegmentIndicator(currentActive);
    if (AppState.activeTab === 'overview') renderSpendingChart();
  });
}

function setupEventListeners() {
  // Month selector
  const monthSelect = document.getElementById('activeMonthSelect');
  if (monthSelect) {
    monthSelect.addEventListener('change', async (e) => {
      AppState.activeMonth = e.target.value;
      await loadInitialData();
    });
  }

  // Month navigation arrows
  document.getElementById('prevMonthBtn')?.addEventListener('click', async () => {
    shiftMonth(-1);
  });
  document.getElementById('nextMonthBtn')?.addEventListener('click', async () => {
    shiftMonth(1);
  });

  // Filters
  document.getElementById('filterCategory')?.addEventListener('change', (e) => {
    AppState.categoryFilter = e.target.value;
    fetchExpenses();
  });
  document.getElementById('filterPayment')?.addEventListener('change', (e) => {
    AppState.paymentFilter = e.target.value;
    fetchExpenses();
  });
  document.getElementById('filterSearch')?.addEventListener('input', (e) => {
    AppState.searchQuery = e.target.value;
    fetchExpenses();
  });

  // Expense form submit
  document.getElementById('expenseForm')?.addEventListener('submit', handleExpenseSubmit);
  
  // Copilot input
  document.getElementById('copilotSendBtn')?.addEventListener('click', handleCopilotSubmit);
  document.getElementById('copilotInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleCopilotSubmit();
  });

  // Window resize chart repaint
  window.addEventListener('resize', () => {
    renderSpendingChart();
    const activeTab = document.querySelector('.segment-tab.active');
    if (activeTab) window.motion.updateSegmentIndicator(activeTab);
  });
}

function shiftMonth(delta) {
  if (AppState.activeMonth === 'all') {
    AppState.activeMonth = AppState.availableMonths[0]?.value || '2026-08';
    const select = document.getElementById('activeMonthSelect');
    if (select) select.value = AppState.activeMonth;
    loadInitialData();
    return;
  }

  const [yyyy, mm] = AppState.activeMonth.split('-').map(Number);
  const d = new Date(yyyy, mm - 1 + delta, 1);
  const newYyyy = d.getFullYear();
  const newMm = String(d.getMonth() + 1).padStart(2, '0');
  AppState.activeMonth = `${newYyyy}-${newMm}`;
  
  const select = document.getElementById('activeMonthSelect');
  if (select) select.value = AppState.activeMonth;
  loadInitialData();
}

// =========================================================================
// BUDGET MANAGEMENT (SELECT & EDIT BUDGETS)
// =========================================================================
function openBudgetModal() {
  const container = document.getElementById('budgetEditList');
  if (!container) return;

  const categories = AppState.categories.length > 0 ? AppState.categories : Object.keys(DEFAULT_BUDGETS_MAP).map(k => ({ name: k }));
  
  container.innerHTML = categories.map(cat => {
    const name = cat.name;
    const currentVal = AppState.budgets[name] !== undefined ? AppState.budgets[name] : (DEFAULT_BUDGETS_MAP[name] || 100);
    const icon = CATEGORY_ICONS[name] || '💸';

    return `
      <div class="budget-edit-row">
        <div class="budget-row-label">
          <span>${icon}</span>
          <span>${name}</span>
        </div>
        <div class="budget-row-input-group">
          <span class="budget-currency-symbol">$</span>
          <input type="number" step="10" min="0" value="${currentVal}" data-category="${name}" class="form-input budget-input-field budget-val-input" oninput="updateBudgetModalTotal()">
        </div>
      </div>
    `;
  }).join('');

  updateBudgetModalTotal();
  window.motion.openModal('budgetModal');
}

function updateBudgetModalTotal() {
  const inputs = document.querySelectorAll('.budget-val-input');
  let total = 0;
  inputs.forEach(inp => {
    const v = parseFloat(inp.value);
    if (!isNaN(v) && v > 0) total += v;
  });

  const totalEl = document.getElementById('budgetEditTotalSum');
  if (totalEl) totalEl.textContent = formatCurrency(total);
}

function resetDefaultBudgets() {
  const inputs = document.querySelectorAll('.budget-val-input');
  inputs.forEach(inp => {
    const cat = inp.getAttribute('data-category');
    inp.value = DEFAULT_BUDGETS_MAP[cat] !== undefined ? DEFAULT_BUDGETS_MAP[cat] : 100;
  });
  updateBudgetModalTotal();
  window.motion.toast('Reset to standard recommended defaults', 'info');
}

async function saveBudgetsForm() {
  const inputs = document.querySelectorAll('.budget-val-input');
  const updatedBudgets = {};

  inputs.forEach(inp => {
    const cat = inp.getAttribute('data-category');
    const val = parseFloat(inp.value) || 0;
    updatedBudgets[cat] = val;
  });

  try {
    window.motion.showIsland('Saving budget targets...', 'loading', 0);
    await apiCall('/api/budgets', 'POST', { budgets: updatedBudgets });
    AppState.budgets = updatedBudgets;
    window.motion.hideIsland();
    window.motion.closeModal('budgetModal');
    window.motion.toast('Monthly budget targets updated successfully!', 'success');
    
    await fetchSummary();
    renderBudgetRings();
  } catch (err) {
    window.motion.hideIsland();
    window.motion.toast(`Failed to save budgets: ${err.message}`, 'error');
  }
}

// =========================================================================
// EXPENSE CRUD
// =========================================================================
function openNewExpenseModal() {
  AppState.editingExpenseId = null;
  document.getElementById('expenseModalTitle').textContent = 'Log New Expense';
  document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('expenseAmount').value = '';
  document.getElementById('expenseDescription').value = '';
  window.motion.openModal('expenseModal', document.getElementById('logExpenseBtn'));
}

function openEditExpenseModal(id) {
  const exp = AppState.expenses.find(e => String(e.id) === String(id));
  if (!exp) return;

  AppState.editingExpenseId = id;
  document.getElementById('expenseModalTitle').textContent = 'Edit Expense';
  document.getElementById('expenseDate').value = exp.date;
  document.getElementById('expenseAmount').value = exp.amount;
  document.getElementById('expenseCategory').value = exp.category;
  document.getElementById('expensePayment').value = exp.payment_method || 'Credit Card';
  document.getElementById('expenseDescription').value = exp.description || '';
  window.motion.openModal('expenseModal');
}

async function handleExpenseSubmit(e) {
  e.preventDefault();
  const date = document.getElementById('expenseDate').value;
  const amount = parseFloat(document.getElementById('expenseAmount').value);
  const category = document.getElementById('expenseCategory').value;
  const payment_method = document.getElementById('expensePayment').value;
  const description = document.getElementById('expenseDescription').value.trim();

  if (!date || isNaN(amount) || amount <= 0) {
    window.motion.toast('Please enter a valid date and positive amount', 'error');
    return;
  }

  try {
    if (AppState.editingExpenseId) {
      await apiCall(`/api/expenses/${AppState.editingExpenseId}`, 'PUT', {
        date, amount, category, payment_method, description
      });
      window.motion.toast('Expense updated successfully!', 'success');
    } else {
      await apiCall('/api/expenses', 'POST', {
        date, amount, category, payment_method, description
      });
      window.motion.toast('Expense added to ledger!', 'success');
    }

    window.motion.closeModal('expenseModal');
    await loadInitialData();
  } catch (err) {
    window.motion.toast(`Failed to save: ${err.message}`, 'error');
  }
}

async function deleteExpenseItem(id) {
  if (!confirm('Are you sure you want to delete this expense?')) return;
  try {
    await apiCall(`/api/expenses/${id}`, 'DELETE');
    window.motion.toast('Expense removed from Excel', 'info');
    await loadInitialData();
  } catch (err) {
    window.motion.toast(`Failed to delete: ${err.message}`, 'error');
  }
}

// =========================================================================
// AI STATEMENT DROPZONE
// =========================================================================
function setupAirDropZone() {
  const dropzone = document.getElementById('airdropZone');
  const fileInput = document.getElementById('statementFileInput');
  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => fileInput.click());

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleStatementFileUpload(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      handleStatementFileUpload(fileInput.files[0]);
    }
  });
}

async function handleStatementFileUpload(file) {
  window.motion.showIsland(`Processing ${file.name} with Expensz AI...`, 'loading', 0);
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await apiCall('/api/upload-statement', 'POST', formData, true);
    window.motion.hideIsland();
    window.motion.toast(`Extracted ${res.count} transactions!`, 'success');
    
    AppState.stagedStatementTransactions = res.transactions || [];
    renderStatementReviewTable();
    window.motion.openModal('statementReviewModal');
  } catch (err) {
    window.motion.hideIsland();
    window.motion.toast(`Parsing failed: ${err.message}`, 'error');
  }
}

function renderStatementReviewTable() {
  const tbody = document.getElementById('stagedTransactionsBody');
  if (!tbody) return;

  tbody.innerHTML = AppState.stagedStatementTransactions.map((tx, idx) => `
    <tr>
      <td><input type="checkbox" checked data-idx="${idx}" class="staged-checkbox"></td>
      <td><input type="date" value="${tx.date}" class="form-input form-input-sm staged-date" data-idx="${idx}"></td>
      <td><input type="text" value="${escapeHtml(tx.description)}" class="form-input form-input-sm staged-desc" data-idx="${idx}"></td>
      <td>
        <select class="form-input form-input-sm staged-cat" data-idx="${idx}">
          ${AppState.categories.map(c => `<option value="${c.name}" ${c.name === tx.category ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </td>
      <td><input type="number" step="0.01" value="${tx.amount}" class="form-input form-input-sm staged-amount" data-idx="${idx}"></td>
    </tr>
  `).join('');
}

async function commitStagedTransactions() {
  const rows = document.querySelectorAll('#stagedTransactionsBody tr');
  const itemsToCommit = [];

  rows.forEach(row => {
    const check = row.querySelector('.staged-checkbox');
    if (check && check.checked) {
      const date = row.querySelector('.staged-date').value;
      const description = row.querySelector('.staged-desc').value;
      const category = row.querySelector('.staged-cat').value;
      const amount = parseFloat(row.querySelector('.staged-amount').value);

      itemsToCommit.push({
        date,
        description,
        category,
        amount,
        payment_method: 'Statement Import'
      });
    }
  });

  if (itemsToCommit.length === 0) {
    window.motion.toast('No transactions selected', 'info');
    return;
  }

  try {
    window.motion.showIsland(`Importing ${itemsToCommit.length} records into Excel...`, 'loading', 0);
    await apiCall('/api/expenses/bulk', 'POST', { items: itemsToCommit });
    window.motion.hideIsland();
    window.motion.closeModal('statementReviewModal');
    window.motion.toast(`Successfully imported ${itemsToCommit.length} records!`, 'success');
    await loadInitialData();
  } catch (err) {
    window.motion.hideIsland();
    window.motion.toast(`Import failed: ${err.message}`, 'error');
  }
}

// =========================================================================
// EXPENSZ AI (COPILOT & RICH MARKDOWN RENDERER)
// =========================================================================
function formatAiResponse(rawText) {
  if (!rawText) return '';

  let html = rawText;

  // 1. Escape HTML safely
  html = escapeHtml(html);

  // 2. Format Headers ### Header -> <h4>Header</h4>
  html = html.replace(/###\s+(.*?)(?:\n|$)/g, '<h4>✨ $1</h4>');
  html = html.replace(/##\s+(.*?)(?:\n|$)/g, '<h3>$1</h3>');

  // 3. Format Currency Amounts (e.g. $1,450.00 or $250.00) -> <span class="ai-amount-pill">$...</span>
  html = html.replace(/\$([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g, '<span class="ai-amount-pill">$$$1</span>');

  // 4. Format Bold **Text** -> <strong>Text</strong>
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // 5. Format Lists (* item or - item or 1. item)
  const lines = html.split('\n');
  let inList = false;
  let listType = 'ul';
  let formattedLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const isBullet = line.startsWith('* ') || line.startsWith('- ');
    const numMatch = line.match(/^(\d+)\.\s+(.*)/);

    if (isBullet) {
      if (!inList) {
        formattedLines.push('<ul>');
        inList = true;
        listType = 'ul';
      }
      formattedLines.push(`<li>${line.substring(2)}</li>`);
    } else if (numMatch) {
      if (!inList) {
        formattedLines.push('<ol>');
        inList = true;
        listType = 'ol';
      }
      formattedLines.push(`<li>${numMatch[2]}</li>`);
    } else {
      if (inList) {
        formattedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
        inList = false;
      }
      if (line) {
        formattedLines.push(`<p>${line}</p>`);
      }
    }
  }

  if (inList) {
    formattedLines.push(listType === 'ul' ? '</ul>' : '</ol>');
  }

  return `<div class="ai-formatted-content">${formattedLines.join('')}</div>`;
}

async function handleCopilotSubmit() {
  const input = document.getElementById('copilotInput');
  const message = input?.value.trim();
  if (!message) return;

  input.value = '';
  appendCopilotMessage(message, 'user');

  // Show pulsing thought indicator
  const thoughtBubble = appendCopilotLoading();

  try {
    const res = await apiCall('/api/copilot/chat', 'POST', {
      message,
      history: AppState.copilotHistory,
      month: AppState.activeMonth
    });

    if (thoughtBubble && thoughtBubble.parentNode) {
      thoughtBubble.parentNode.removeChild(thoughtBubble);
    }

    const reply = res.data?.reply || 'I processed your query against your ledger.';
    appendCopilotMessage(reply, 'assistant');
    AppState.copilotHistory.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  } catch (err) {
    if (thoughtBubble && thoughtBubble.parentNode) {
      thoughtBubble.parentNode.removeChild(thoughtBubble);
    }
    appendCopilotMessage(`Sorry, I encountered an issue: ${err.message}`, 'assistant');
  }
}

function appendCopilotLoading() {
  const container = document.getElementById('copilotMessages');
  if (!container) return null;

  const bubble = document.createElement('div');
  bubble.className = 'copilot-bubble assistant';
  bubble.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px; color: var(--text-tertiary);">
      <div class="copilot-aura-sphere" style="width: 12px; height: 12px;"></div>
      <span>Expensz AI is analyzing your ledger...</span>
    </div>
  `;
  container.appendChild(bubble);
  container.scrollTop = container.scrollHeight;
  return bubble;
}

function sendPromptQuery(text) {
  const input = document.getElementById('copilotInput');
  if (input) {
    input.value = text;
    handleCopilotSubmit();
  }
}

function appendCopilotMessage(text, role) {
  const container = document.getElementById('copilotMessages');
  if (!container) return;

  const bubble = document.createElement('div');
  bubble.className = `copilot-bubble ${role}`;
  
  if (role === 'assistant') {
    bubble.innerHTML = formatAiResponse(text);
  } else {
    bubble.textContent = text;
  }

  container.appendChild(bubble);
  container.scrollTop = container.scrollHeight;
}

// =========================================================================
// ⌘K COMMAND PALETTE
// =========================================================================
function setupCommandPalette() {
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      toggleCommandPalette();
    }
    if (e.key === 'Escape') {
      window.motion.closeModal('cmdkModal');
      window.motion.closeModal('expenseModal');
      window.motion.closeModal('budgetModal');
      window.motion.closeModal('workspaceModal');
      window.motion.closeModal('statementReviewModal');
      window.motion.closeModal('clearConfirmModal');
    }
  });

  document.getElementById('cmdkTriggerBtn')?.addEventListener('click', toggleCommandPalette);
}

function toggleCommandPalette() {
  const modal = document.getElementById('cmdkModal');
  if (modal.classList.contains('open')) {
    window.motion.closeModal('cmdkModal');
  } else {
    window.motion.openModal('cmdkModal');
    setTimeout(() => document.getElementById('cmdkInput')?.focus(), 50);
  }
}

function executeCmdkAction(action) {
  window.motion.closeModal('cmdkModal');
  switch (action) {
    case 'new_expense':
      openNewExpenseModal();
      break;
    case 'edit_budgets':
      openBudgetModal();
      break;
    case 'upload_statement':
      document.querySelector('[data-view="airdrop"]')?.click();
      break;
    case 'copilot':
      document.querySelector('[data-view="copilot"]')?.click();
      break;
    case 'export_excel':
      downloadExcelLedger();
      break;
    case 'toggle_theme':
      toggleTheme();
      break;
    case 'clear_expenses':
      openClearExpensesModal();
      break;
    case 'switch_workspace':
      openWorkspaceModal();
      break;
  }
}

// =========================================================================
// CLEAR EXPENSES MODAL
// =========================================================================
function openClearExpensesModal() {
  const countEl = document.getElementById('clearConfirmCount');
  const labelEl = document.getElementById('clearConfirmMonthLabel');
  const isAllTime = (AppState.activeMonth === 'all');
  const periodLabel = isAllTime ? 'All Time' : (AppState.summary?.active_month_label || 'Selected Month');

  if (countEl) countEl.textContent = `${AppState.expenses.length}`;
  if (labelEl) labelEl.textContent = periodLabel;

  window.motion.openModal('clearConfirmModal');
}

async function confirmClearExpenses() {
  try {
    window.motion.showIsland('Deleting expenses from Excel...', 'loading', 0);
    const res = await apiCall(`/api/expenses/clear-all?month=${encodeURIComponent(AppState.activeMonth)}`, 'DELETE');
    window.motion.hideIsland();
    window.motion.closeModal('clearConfirmModal');
    window.motion.toast(res.message || 'Expenses cleared successfully!', 'info');
    await loadInitialData();
  } catch (err) {
    window.motion.hideIsland();
    window.motion.toast(`Failed to clear: ${err.message}`, 'error');
  }
}

// =========================================================================
// WORKSPACE & EXCEL EXPORT
// =========================================================================
function openWorkspaceModal() {
  document.getElementById('workspaceInput').value = AppState.userWorkspace === 'default' ? '' : AppState.userWorkspace;
  window.motion.openModal('workspaceModal');
}

async function saveWorkspace() {
  const val = document.getElementById('workspaceInput').value.trim() || 'default';
  AppState.userWorkspace = val;
  localStorage.setItem('expenz_workspace', val);
  updateWorkspaceBadge();
  window.motion.closeModal('workspaceModal');
  window.motion.toast(`Switched to vault: ${val}`, 'success');
  await loadInitialData();
}

function downloadExcelLedger() {
  window.location.href = `/download-excel?user_id=${encodeURIComponent(AppState.userWorkspace)}`;
  window.motion.toast('Downloading Excel Ledger snapshot...', 'info');
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
