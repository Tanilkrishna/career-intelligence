import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

export default function ProgressChart({ history = [] }) {
  const chartData = history.map((entry) => ({
    date: new Date(entry.timestamp || entry.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    completion: entry.completionPercentage ?? entry.completion ?? 0,
  }));

  if (!chartData.length) {
    return (
      <div className="card">
        <div className="card-title">Progress Over Time</div>
        <div className="empty-state-small">
          <TrendingUp size={20} />
          <p>Progress data will appear here as you complete milestones.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">Progress Over Time</div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="progressGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6B7280' }} />
            <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} domain={[0, 100]} unit="%" />
            <Tooltip
              contentStyle={{
                background: '#fff',
                border: '1px solid #E5E7EB',
                borderRadius: 8,
                fontSize: 13,
              }}
              formatter={(value) => [`${value}%`, 'Completion']}
            />
            <Area
              type="monotone"
              dataKey="completion"
              stroke="#2563EB"
              strokeWidth={2}
              fill="url(#progressGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
