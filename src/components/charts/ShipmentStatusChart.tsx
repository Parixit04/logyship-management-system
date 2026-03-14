import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { analyticsAPI } from '@/services/api';

const COLORS = {
  pending: '#f59e0b',
  in_transit: '#3b82f6',
  at_dock: '#a855f7',
  loading: '#06b6d4',
  completed: '#10b981',
  delayed: '#ef4444',
  cancelled: '#6b7280',
};

export default function ShipmentStatusChart() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await analyticsAPI.getShipmentsByStatus();
        const chartData = response.distribution.map((item: any) => ({
          name: item.status.replace('_', ' ').toUpperCase(),
          value: item.count,
          color: COLORS[item.status as keyof typeof COLORS] || '#6b7280',
        }));
        setData(chartData);
      } catch (error) {
        console.error('Failed to fetch status data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="h-64 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          paddingAngle={5}
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--card, #fff)',
            border: '1px solid var(--border, #eee)',
            borderRadius: '8px',
            color: 'var(--foreground, #333)',
          }}
          formatter={(value: number) => [value, 'Count']}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          iconType="circle"
          formatter={(value) => <span style={{ color: 'var(--foreground, #333)' }} className="text-sm capitalize">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
