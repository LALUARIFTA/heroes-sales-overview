import { appData, uiState } from '../data/store.js';
import { CATEGORIES, DAYS, PERIOD_MULTIPLIERS } from '../data/constants.js';

export function computeDashboardStats() {
  const mult = PERIOD_MULTIPLIERS[uiState.globalPeriod] || 1.0;
  const validOrders = appData.orders.filter(o => o.status !== 'Failed' && o.status !== 'Refund');
  const baseRevenue = validOrders.reduce((s, o) => s + (Number(o.amount) || 0), 0);
  const totalRevenue = baseRevenue * mult;

  const baseOrderUnits = appData.orders.reduce((s, o) => s + (Number(o.items) || 1), 0);
  const scaledOrders = Math.max(1, Math.round((baseOrderUnits + 2195) * mult));
  const aov = totalRevenue / Math.max(1, scaledOrders);

  const returningCount = appData.customers.filter(c => c.tier === 'VIP' || c.tier === 'Returning').length;
  const returningRate = appData.customers.length ? Math.round((returningCount / appData.customers.length) * 100) : 0;

  // Daily revenue breakdown for Mon-Sun bar chart
  const rangeMult = uiState.revenueRange === 'Last week' ? 0.91 : (uiState.revenueRange === 'This month' ? 1.12 : 1.0);
  const dayTotals = DAYS.map(day => {
    const sum = appData.orders
      .filter(o => o.day === day && !uiState.hiddenCategories.has(o.category))
      .reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
    return Math.round(sum * rangeMult);
  });

  // Category breakdown
  const categoryTotals = CATEGORIES.map(cat => {
    const sum = appData.orders
      .filter(o => o.category === cat.id)
      .reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
    return { ...cat, total: Math.round(sum * mult) };
  });

  // Needs attention live counters
  const outOfStock = appData.products.filter(p => Number(p.stock) === 0).length;
  const lowStock = appData.products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= 12).length;
  const pendingReviews = appData.pendingReviews.length;
  const failedPayments = appData.orders.filter(o => o.status === 'Failed').length;
  const refundRequests = appData.orders.filter(o => o.status === 'Refund').length;
  const abandonedCarts = Math.max(8, Math.round(38 * mult));

  return {
    totalRevenue,
    scaledOrders,
    aov,
    returningRate,
    dayTotals,
    categoryTotals,
    attention: { outOfStock, lowStock, pendingReviews, failedPayments, refundRequests, abandonedCarts }
  };
}

export function getStoreMetricsData(period, returningRate) {
  const suffix = period === 'Daily' ? 'vs. yesterday' : (period === 'Weekly' ? 'vs. last week' : 'vs. last month');
  const presets = {
    Daily: [
      { label: 'Conversion rate', value: '3.8%', delta: '+0.4%', up: true, suffix },
      { label: 'Repeat purchase rate', value: Math.min(95, returningRate - 28) + '%', delta: '+1.2%', up: true, suffix },
      { label: 'Cart abandonment', value: '26.4%', delta: '+1.1%', up: false, suffix },
      { label: 'Return rate', value: '4.2%', delta: '-0.8%', up: true, suffix },
      { label: 'Store sessions', value: '3.4k', delta: '+8.5%', up: true, suffix },
      { label: 'Gross margin', value: '68.4%', delta: '-0.4%', up: false, suffix }
    ],
    Weekly: [
      { label: 'Conversion rate', value: '3.6%', delta: '+0.9%', up: true, suffix },
      { label: 'Repeat purchase rate', value: Math.min(95, returningRate - 31) + '%', delta: '+2.1%', up: true, suffix },
      { label: 'Cart abandonment', value: '28.1%', delta: '+1.7%', up: false, suffix },
      { label: 'Return rate', value: '5.1%', delta: '+0.9%', up: false, suffix },
      { label: 'Store sessions', value: '24.8k', delta: '+14%', up: true, suffix },
      { label: 'Gross margin', value: '67.9%', delta: '+0.6%', up: true, suffix }
    ],
    Monthly: [
      { label: 'Conversion rate', value: '3.4%', delta: '+0.6%', up: true, suffix },
      { label: 'Repeat purchase rate', value: '31%', delta: '+1.8%', up: true, suffix },
      { label: 'Cart abandonment', value: '29.2%', delta: '+2.1%', up: false, suffix },
      { label: 'Return rate', value: '5.8%', delta: '+3.2%', up: false, suffix },
      { label: 'Store sessions', value: '94.2k', delta: '+12%', up: true, suffix },
      { label: 'Gross margin', value: '68.5%', delta: '-0.9%', up: false, suffix }
    ]
  };
  return presets[period] || presets.Monthly;
}
