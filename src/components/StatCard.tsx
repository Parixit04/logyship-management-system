import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ElementType;
  trend?: 'up' | 'down' | 'neutral';
  change?: number;
  color?: 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'amber';
}

const bgColorVariants = {
  blue: 'bg-logy-blue/10 text-logy-blue',
  green: 'bg-logy-green/10 text-logy-green',
  orange: 'bg-logy-orange/10 text-logy-orange',
  red: 'bg-logy-red/10 text-logy-red',
  purple: 'bg-logy-purple/10 text-logy-purple',
  amber: 'bg-logy-yellow/10 text-logy-yellow',
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend = 'neutral',
  change = 0,
  color = 'blue',
}: StatCardProps) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-logy-green' : trend === 'down' ? 'text-logy-red' : 'text-logy-gray';

  return (
    <Card className="card-hover">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
            {change !== undefined && (
              <div className={`flex items-center gap-1 mt-2 ${trendColor}`}>
                <TrendIcon className="w-4 h-4" />
                <span className="text-sm font-medium">
                  {change > 0 ? '+' : ''}{change}%
                </span>
                <span className="text-sm text-muted-foreground">vs last week</span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl ${bgColorVariants[color]} flex items-center justify-center`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
