import { getDefaultData } from './demo.js';
import { showToast } from '../lib/ui.js';

const STORAGE_KEY = 'heroes_commerce_dashboard_v1';

export let appData = loadData();

export const uiState = {
  currentPage: 'overview',
  globalPeriod: 'This month',
  metricsPeriod: 'Monthly',
  revenueRange: 'This week',
  activeCategoryFilter: null,
  activeDayFilter: null,
  hiddenCategories: new Set(),
  sidebarCollapsed: false,
  tables: {
    overviewOrders: { search: '', status: 'All', category: 'All', sortBy: 'date', sortDir: 'desc', page: 1, perPage: 5, selected: new Set() },
    orders: { search: '', status: 'All', category: 'All', sortBy: 'date', sortDir: 'desc', page: 1, perPage: 6, selected: new Set() },
    products: { search: '', status: 'All', category: 'All', sortBy: 'sales', sortDir: 'desc', page: 1, perPage: 6, selected: new Set() },
    customers: { search: '', status: 'All', sortBy: 'spent', sortDir: 'desc', page: 1, perPage: 6, selected: new Set() },
    campaigns: { search: '', status: 'All', sortBy: 'revenue', sortDir: 'desc', page: 1, perPage: 5, selected: new Set() }
  }
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultData();
    const parsed = JSON.parse(raw);
    let defaults;
    const collection = key => Array.isArray(parsed[key]) ? parsed[key] : (defaults ??= getDefaultData())[key];
    return {
      orders: collection('orders'),
      products: collection('products'),
      customers: collection('customers'),
      campaigns: collection('campaigns'),
      pendingReviews: collection('pendingReviews'),
      notifications: collection('notifications')
    };
  } catch {
    return getDefaultData();
  }
}

export function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch {
    showToast('Browser storage is unavailable. Changes are kept for this session.', 'warning');
  }
}

export function resetData() {
  appData = getDefaultData();
  saveData();
}
