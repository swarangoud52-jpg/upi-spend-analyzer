import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeCategoryTotals,
  computeMonthlyTrend,
  computeTopMerchants,
  computeTotals,
  formatINR,
} from '../lib/analytics';
import type { CategorizedTransaction } from '../types/transaction';

interface DashboardProps {
  transactions: CategorizedTransaction[];
}

const CHART_COLORS = [
  '#e2e8f0',
  '#d4af37',
  '#60a5fa',
  '#94a3b8',
  '#93c5fd',
  '#c7d2fe',
];

const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: 'rgba(6, 16, 40, 0.94)',
  border: '1px solid rgba(203, 213, 225, 0.32)',
  borderRadius: '10px',
  color: '#f8fafc',
  boxShadow: '0 12px 28px rgba(2, 6, 23, 0.5)',
};

const TOOLTIP_ITEM_STYLE = {
  color: '#e2e8f0',
};

const TOOLTIP_LABEL_STYLE = {
  color: '#e6c86e',
  fontWeight: 600,
  marginBottom: '0.2rem',
};

const formatTooltipValue = (value: unknown): string => formatINR(Number(value ?? 0));

export function Dashboard({ transactions }: DashboardProps) {
  const totals = useMemo(() => computeTotals(transactions), [transactions]);
  const categories = useMemo(() => computeCategoryTotals(transactions), [transactions]);
  const monthly = useMemo(() => computeMonthlyTrend(transactions), [transactions]);
  const topMerchants = useMemo(() => computeTopMerchants(transactions, 5), [transactions]);

  const maxMerchantAmount = topMerchants[0]?.amount ?? 0;

  return (
    <section className="dashboard" aria-labelledby="dashboard-heading">
      <h2 id="dashboard-heading" className="sr-only">
        Spending dashboard
      </h2>

      <div className="summary-card" aria-label="Spending summary">
        <div className="summary-card-top">
          <span className="summary-eyebrow">Statement Summary</span>
          <span className="summary-chip" aria-hidden="true" />
        </div>

        <div className="summary-card-figures">
          <div className="summary-figure">
            <span className="summary-label">Total Spent</span>
            <strong className="summary-amount summary-amount-spent">
              {formatINR(totals.totalSpent)}
            </strong>
          </div>
          <div className="summary-figure">
            <span className="summary-label">Total Received</span>
            <strong className="summary-amount summary-amount-received">
              {formatINR(totals.totalReceived)}
            </strong>
          </div>
        </div>

        <div className="summary-card-footer">
          <div className="summary-meta">
            <span className="summary-meta-label">Net Cashflow</span>
            <strong
              className={`summary-meta-value ${totals.net >= 0 ? 'stat-credit' : 'stat-debit'}`}
            >
              {totals.net >= 0 ? '+' : '-'}
              {formatINR(Math.abs(totals.net))}
            </strong>
          </div>
          <div className="summary-meta">
            <span className="summary-meta-label">Transactions</span>
            <strong className="summary-meta-value">{totals.count}</strong>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3>Spending by Category</h3>
          {categories.length === 0 ? (
            <p className="muted">No debit transactions to chart.</p>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {categories.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={formatTooltipValue}
                    contentStyle={TOOLTIP_CONTENT_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                  />
                  <Legend wrapperStyle={{ color: '#dbe4f0', fontSize: '0.82rem' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <h3>Monthly Trend</h3>
          {monthly.length === 0 ? (
            <p className="muted">No monthly data available.</p>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(203, 213, 225, 0.16)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#b6c5da', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(203, 213, 225, 0.28)' }}
                    tickLine={{ stroke: 'rgba(203, 213, 225, 0.22)' }}
                  />
                  <YAxis
                    tick={{ fill: '#b6c5da', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(203, 213, 225, 0.28)' }}
                    tickLine={{ stroke: 'rgba(203, 213, 225, 0.22)' }}
                  />
                  <Tooltip
                    formatter={formatTooltipValue}
                    contentStyle={TOOLTIP_CONTENT_STYLE}
                    itemStyle={TOOLTIP_ITEM_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    cursor={{ fill: 'rgba(203, 213, 225, 0.08)' }}
                  />
                  <Legend wrapperStyle={{ color: '#dbe4f0', fontSize: '0.82rem' }} />
                  <Bar dataKey="spent" name="Spent" fill="#d4af37" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" name="Received" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Top Merchants (by spend)</h3>
        {topMerchants.length === 0 ? (
          <p className="muted">No debit transactions yet.</p>
        ) : (
          <ul className="merchant-list">
            {topMerchants.map((item) => {
              const widthPct = maxMerchantAmount > 0 ? (item.amount / maxMerchantAmount) * 100 : 0;
              return (
                <li key={item.merchant} className="merchant-item">
                  <div className="merchant-row">
                    <span>
                      <strong>{item.merchant}</strong>{' '}
                      <span className="muted">
                        ({item.count} txn{item.count === 1 ? '' : 's'})
                      </span>
                    </span>
                    <span className="num">{formatINR(item.amount)}</span>
                  </div>
                  <div className="merchant-bar-track" aria-hidden="true">
                    <div className="merchant-bar-fill" style={{ width: `${widthPct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
