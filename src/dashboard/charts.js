import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController,
  Filler, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip,
} from 'chart.js';
import { appData, uiState } from '../data/store.js';
import { CATEGORIES, DAYS } from '../data/constants.js';
import { formatCurrency } from '../lib/format.js';
import { showToast } from '../lib/ui.js';
import { computeDashboardStats } from './metrics.js';

Chart.register(
  ArcElement, BarController, BarElement, CategoryScale, DoughnutController,
  Filler, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip,
);

const chartInstances = {};

function destroyChart(key) {
  if (chartInstances[key]) {
    chartInstances[key].destroy();
    delete chartInstances[key];
  }
}

export function destroyAllCharts() {
  Object.keys(chartInstances).forEach(destroyChart);
}

export function resizeCharts() {
  for (const chart of Object.values(chartInstances)) chart.resize();
}

export function initOverviewRevenueChart(dayTotals, onDayFilter) {
  const canvas = document.getElementById('overview-revenue-chart');
  if (!canvas) return;
  destroyChart('overviewRevenue');

  const maxVal = Math.max(...dayTotals, 24000);
  const peakIndex = dayTotals.indexOf(Math.max(...dayTotals));
  const goalValue = 20000;

  // Custom plugin: Dashed Goal Line ($20k) + Dark Goal Pill + Top Value Pills
  const heroesBarPlugin = {
    id: 'heroesBarPlugin',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea: { left, right, top, bottom }, scales: { y } } = chart;
      ctx.save();

      // 1. Dashed Horizontal Goal Line ($20k)
      const goalY = y.getPixelForValue(goalValue);
      if (goalY >= top && goalY <= bottom) {
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.25;
        ctx.moveTo(left + 6, goalY);
        ctx.lineTo(right - 4, goalY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Goal Dark Pill Badge ("goal $20k") matching screenshot
        const goalText = 'goal $20k';
        ctx.font = '600 10.5px Inter, sans-serif';
        const textW = ctx.measureText(goalText).width;
        const pillW = textW + 16;
        const pillH = 22;
        const pillX = right - pillW - 4;
        const pillY = goalY - pillH / 2;

        ctx.fillStyle = '#111827';
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 11);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(goalText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      }

      // 2. Floating Value Labels above each bar
      const meta = chart.getDatasetMeta(0);
      meta.data.forEach((bar, i) => {
        const val = dayTotals[i] || 0;
        const label = formatCurrency(val, true);
        const isPeak = i === peakIndex && val > 0;
        const isSelected = uiState.activeDayFilter === DAYS[i];

        ctx.font = (isPeak || isSelected) ? '700 11px Inter, sans-serif' : '600 10.5px Inter, sans-serif';
        const tw = ctx.measureText(label).width;
        const pw = tw + 14;
        const ph = 20;
        const px = bar.x - pw / 2;
        const py = bar.y - ph - 7;

        if (isPeak || isSelected) {
          ctx.fillStyle = '#4F46E5';
          drawRoundedRect(ctx, px, py, pw, ph, 10);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
        } else {
          ctx.fillStyle = '#F8FAFC';
          drawRoundedRect(ctx, px, py, pw, ph, 8);
          ctx.fill();
          ctx.fillStyle = '#334155';
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bar.x, py + ph / 2 + 0.5);
      });

      ctx.restore();
    }
  };

  const bgColors = dayTotals.map((_, i) => {
    if (uiState.activeDayFilter === DAYS[i]) return '#4F46E5';
    if (i === peakIndex) return '#A5B4FC';
    return '#EEF2FF';
  });
  const hoverColors = dayTotals.map((_, i) => i === peakIndex ? '#4F46E5' : '#C7D2FE');

  chartInstances.overviewRevenue = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: DAYS,
      datasets: [{
        label: 'Daily Revenue',
        data: dayTotals,
        backgroundColor: bgColors,
        hoverBackgroundColor: hoverColors,
        borderRadius: { topLeft: 14, topRight: 14, bottomLeft: 10, bottomRight: 10 },
        borderSkipped: false,
        barPercentage: 0.68,
        categoryPercentage: 0.84
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600, easing: 'easeOutQuart' },
      layout: { padding: { top: 32, right: 6, left: 0, bottom: 0 } },
      onClick: (event, elements) => {
        if (elements && elements.length > 0) {
          const idx = elements[0].index;
          const clickedDay = DAYS[idx];
          uiState.activeDayFilter = uiState.activeDayFilter === clickedDay ? null : clickedDay;
          uiState.tables.overviewOrders.page = 1;
          // Redrawing the overview destroys this chart; let its click handler finish first.
          queueMicrotask(onDayFilter);
          if (uiState.activeDayFilter) {
            showToast(`Cross-filtered orders for ${clickedDay}`, 'info');
          }
        }
      },
      onHover: (event, elements) => {
        event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111827',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 12,
          cornerRadius: 12,
          displayColors: true,
          callbacks: {
            title: (items) => `${items[0].label} — Daily Sales`,
            label: (ctx) => {
              const val = ctx.parsed.y || 0;
              const diff = ((val - goalValue) / goalValue * 100).toFixed(1);
              const sign = diff >= 0 ? '+' : '';
              return ` Revenue: ${formatCurrency(val)} (${sign}${diff}% vs goal)`;
            },
            afterLabel: () => ' Click bar to cross-filter table'
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: (ctx) => {
              const i = ctx.index;
              return (i === peakIndex || uiState.activeDayFilter === DAYS[i]) ? '#4F46E5' : '#64748B';
            },
            font: (ctx) => ({
              family: 'Inter',
              size: 12,
              weight: (ctx.index === peakIndex || uiState.activeDayFilter === DAYS[ctx.index]) ? '700' : '500'
            })
          }
        },
        y: {
          min: 0,
          suggestedMax: Math.ceil(maxVal / 6000) * 6000 + 2000,
          border: { display: false },
          grid: {
            color: '#F1F5F9',
            drawTicks: false
          },
          ticks: {
            stepSize: 6000,
            padding: 8,
            color: '#94A3B8',
            font: { family: 'Inter', size: 11 },
            callback: (v) => v === 0 ? '$0' : `$${v / 1000}k`
          }
        }
      }
    },
    plugins: [heroesBarPlugin]
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function initOrdersBreakdownChart() {
  const canvas = document.getElementById('orders-breakdown-chart');
  if (!canvas) return;
  destroyChart('ordersBreakdown');

  const labels = CATEGORIES.map(c => c.id);
  const completedData = labels.map(cat => appData.orders.filter(o => o.category === cat && o.status === 'Completed').reduce((s, o) => s + Number(o.amount || 0), 0));
  const otherData = labels.map(cat => appData.orders.filter(o => o.category === cat && o.status !== 'Completed').reduce((s, o) => s + Number(o.amount || 0), 0));

  chartInstances.ordersBreakdown = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Completed Revenue', data: completedData, backgroundColor: '#4F46E5', borderRadius: 8, barPercentage: 0.55 },
        { label: 'Processing / Issues', data: otherData, backgroundColor: '#F59E0B', borderRadius: 8, barPercentage: 0.55 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, font: { size: 12 } } },
        tooltip: {
          backgroundColor: '#111827',
          padding: 10,
          cornerRadius: 10,
          callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { border: { display: false }, grid: { color: '#F1F5F9' }, ticks: { callback: v => '$' + (v / 1000) + 'k' } }
      }
    }
  });
}

export function initAnalyticsCharts() {
  const trendCanvas = document.getElementById('analytics-trend-chart');
  const donutCanvas = document.getElementById('analytics-doughnut-chart');
  const stats = computeDashboardStats();

  if (trendCanvas) {
    destroyChart('analyticsTrend');
    const ctx = trendCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(79, 70, 229, 0.22)');
    grad.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

    chartInstances.analyticsTrend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: DAYS,
        datasets: [
          {
            label: 'Revenue ($)',
            data: stats.dayTotals,
            borderColor: '#4F46E5',
            backgroundColor: grad,
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#4F46E5',
            pointBorderWidth: 2.5
          },
          {
            label: 'Target Benchmark ($)',
            data: [18000, 18500, 19500, 20000, 20000, 21000, 17500],
            borderColor: '#F59E0B',
            borderDash: [5, 5],
            borderWidth: 2,
            fill: false,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8 } },
          tooltip: {
            backgroundColor: '#111827',
            padding: 12,
            cornerRadius: 12,
            callbacks: { label: (c) => ` ${c.dataset.label}: ${formatCurrency(c.parsed.y)}` }
          }
        },
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { border: { display: false }, grid: { color: '#F1F5F9' }, ticks: { callback: v => '$' + (v / 1000) + 'k' } }
        }
      }
    });
  }

  if (donutCanvas) {
    destroyChart('analyticsDoughnut');
    chartInstances.analyticsDoughnut = new Chart(donutCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: stats.categoryTotals.map(c => c.id),
        datasets: [{
          data: stats.categoryTotals.map(c => c.total),
          backgroundColor: stats.categoryTotals.map(c => c.color),
          borderWidth: 3,
          borderColor: '#FFFFFF',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14, font: { size: 11.5 } } },
          tooltip: {
            backgroundColor: '#111827',
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: (ctx) => {
                const sum = ctx.dataset.data.reduce((a, b) => a + b, 0) || 1;
                const pct = ((ctx.parsed / sum) * 100).toFixed(1);
                return ` ${ctx.label}: ${formatCurrency(ctx.parsed, true)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }
}
