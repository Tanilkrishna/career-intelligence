import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const levelToNumber = (level) => {
  if (typeof level === 'number') return level;
  const map = { none: 0, beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
  return map[(level || '').toLowerCase()] ?? 0;
};

export default function SkillComparisonChart({ skills = [] }) {
  const chartData = skills.map((s) => ({
    name: s.skill || s.name,
    'Your Level': levelToNumber(s.currentLevel || s.userLevel),
    'Required': levelToNumber(s.requiredLevel || s.required),
  }));

  if (!chartData.length) {
    return (
      <div className="card">
        <div className="card-title">Skill Comparison</div>
        <div className="empty-state-small">
          <p>No skill comparison data available.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">Skill Comparison</div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 50)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis type="number" domain={[0, 4]} tick={{ fontSize: 12, fill: '#6B7280' }}
              tickFormatter={(v) => ['None', 'Beg', 'Int', 'Adv', 'Exp'][v] || v} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} width={100} />
            <Tooltip
              contentStyle={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, fontSize: 13 }}
              formatter={(value) => {
                const labels = ['None', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];
                return [labels[value] || value, ''];
              }}
            />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <Bar dataKey="Your Level" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={14} />
            <Bar dataKey="Required" fill="#D1D5DB" radius={[0, 4, 4, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
