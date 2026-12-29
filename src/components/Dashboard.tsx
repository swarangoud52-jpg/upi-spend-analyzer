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
  '#0f766e',
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#64748b',
];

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

      <div className="stats-grid">
        <div className="card stat-card">
          <span className="muted">Total Spent</span>
          <strong className="stat-value stat-debit">{formatINR(totals.totalSpent)}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Total Received</span>
          <strong className="stat-value stat-credit">{formatINR(totals.totalReceived)}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Net Cashflow</span>
          <strong className={`stat-value ${totals.net >= 0 ? 'stat-credit' : 'stat-debit'}`}>
            {totals.net >= 0 ? '+' : '-'}
            {formatINR(Math.abs(totals.net))}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Transactions</span>
          <strong className="stat-value">{totals.count}</strong>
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
                  <Tooltip formatter={formatTooltipValue} />
                  <Legend />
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
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip formatter={formatTooltipValue} />
                  <Legend />
                  <Bar dataKey="spent" name="Spent" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" name="Received" fill="#0f766e" radius={[4, 4, 0, 0]} />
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
