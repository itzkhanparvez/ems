'use client';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatCurrency } from '@/lib/utils';

interface CategoryEntry {
  _id: string;
  total: number;
  count: number;
  category: { name: string; icon: string; color: string };
}

interface CategoryChartProps {
  data: CategoryEntry[];
  currency?: string;
}

export function CategoryChart({ data, currency = 'BDT' }: CategoryChartProps) {
  const chartData = data.map((d) => ({
    name: `${d.category.icon} ${d.category.name}`,
    value: d.total,
    color: d.category.color,
    count: d.count,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0];
    return (
      <div className="bg-white border border-slate-100 rounded-xl shadow-lg p-3 text-sm">
        <p className="font-semibold text-slate-900">{d.name}</p>
        <p className="text-slate-600 mt-1">{formatCurrency(d.value, currency)}</p>
        <p className="text-slate-400 text-xs">{d.payload.count} transactions</p>
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
