import { CATEGORIES } from '../data/constants.js';

const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numberFormatter = new Intl.NumberFormat('en-US');

export function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function makeFallbackAvatar(initials, bgHex) {
  const safeInit = escapeHTML((initials || 'HR').slice(0, 2).toUpperCase());
  const bg = bgHex || '#4F46E5';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="16" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Inter,sans-serif" font-weight="700" font-size="28">${safeInit}</text></svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

export function formatCurrency(val, compact = false) {
  const n = Number(val) || 0;
  if (compact) {
    if (Math.abs(n) >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
    if (Math.abs(n) >= 1000) return '$' + (n / 1000).toFixed(1) + 'k';
  }
  return currencyFormatter.format(n);
}

export function formatNumber(val) {
  return numberFormatter.format(Math.round(Number(val) || 0));
}

export function formatDate(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return escapeHTML(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getCategoryMeta(catName) {
  return CATEGORIES.find(c => c.id === catName) || { id: catName || 'Apparel', color: '#4F46E5', bg: '#EEF2FF' };
}

export function getStatusBadge(status) {
  const map = {
    'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Processing': 'bg-primary-50 text-primary-700 border-primary-200/70',
    'Refund': 'bg-slate-100 text-slate-600 border-slate-200',
    'Failed': 'bg-rose-50 text-rose-700 border-rose-200/70',
    'In Stock': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Low Stock': 'bg-amber-50 text-amber-700 border-amber-200/70',
    'Out of Stock': 'bg-rose-50 text-rose-700 border-rose-200/70',
    'VIP': 'bg-primary-50 text-primary-700 border-primary-200/70',
    'Returning': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'New': 'bg-sky-50 text-sky-700 border-sky-200/70',
    'Active': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Paused': 'bg-amber-50 text-amber-700 border-amber-200/70'
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
}
