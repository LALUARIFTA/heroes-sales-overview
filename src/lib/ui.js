import { createIcons,
  AlertCircle, AlertTriangle, Ban, BarChart2, Bell, Box, CheckCircle, CheckCircle2, ChevronDown,
  ChevronUp, ChevronsUpDown, Clock, CreditCard, Crown, DollarSign, Download, Eye, FileJson,
  FileSpreadsheet, Heart, Info, LayoutGrid, Loader, Menu, MousePointerClick, Package, PanelLeft,
  Pencil, Plus, RotateCcw, Search, SearchX, ShieldAlert, ShoppingBag, ShoppingCart, Sliders,
  Sparkles, Tag, Target, Trash2, TrendingDown, TrendingUp, UserPlus, Users, Wallet, X, XCircle,
  Zap
} from 'lucide';
import { escapeHTML, makeFallbackAvatar } from './format.js';

const icons = {
  AlertCircle, AlertTriangle, Ban, BarChart2, Bell, Box, CheckCircle, CheckCircle2, ChevronDown,
  ChevronUp, ChevronsUpDown, Clock, CreditCard, Crown, DollarSign, Download, Eye, FileJson,
  FileSpreadsheet, Heart, Info, LayoutGrid, Loader, Menu, MousePointerClick, Package, PanelLeft,
  Pencil, Plus, RotateCcw, Search, SearchX, ShieldAlert, ShoppingBag, ShoppingCart, Sliders,
  Sparkles, Tag, Target, Trash2, TrendingDown, TrendingUp, UserPlus, Users, Wallet, X, XCircle,
  Zap
};

export function renderIcons() {
  createIcons({ icons, attrs: { 'aria-hidden': 'true' } });
}

export function actions(...calls) {
  return escapeHTML(JSON.stringify(calls));
}

export function installAvatarFallbacks() {
  document.addEventListener('error', ({ target }) => {
    if (!(target instanceof HTMLImageElement) || !Object.hasOwn(target.dataset, 'avatarName')) return;
    const fallback = makeFallbackAvatar(target.dataset.avatarName, target.dataset.avatarColor);
    if (target.getAttribute('src') !== fallback) target.src = fallback;
  }, true);
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const styles = {
    success: { bg: 'bg-slate-900 text-white', icon: 'check-circle-2', iconCls: 'text-emerald-400' },
    info: { bg: 'bg-slate-900 text-white', icon: 'sparkles', iconCls: 'text-primary-400' },
    warning: { bg: 'bg-slate-900 text-white', icon: 'alert-triangle', iconCls: 'text-amber-400' },
    error: { bg: 'bg-rose-600 text-white', icon: 'x-circle', iconCls: 'text-white' }
  };
  const st = styles[type] || styles.info;

  const el = document.createElement('div');
  el.className = `toast-item pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-float ${st.bg} text-[12.5px] font-medium`;
  el.innerHTML = `<i data-lucide="${st.icon}" class="w-4 h-4 shrink-0 ${st.iconCls}"></i><span class="flex-1">${escapeHTML(message)}</span>`;
  container.appendChild(el);
  renderIcons();

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(16px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3200);
}
