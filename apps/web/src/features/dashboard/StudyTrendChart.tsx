import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { StudyTrendPoint } from '@sinapse/shared';
import { EmptyState } from '@sinapse/ui';

interface StudyTrendChartProps {
  data: StudyTrendPoint[];
}

interface TooltipPayloadEntry {
  value?: number;
  payload?: StudyTrendPoint;
}

function CustomTrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload?.length || !payload[0]?.payload) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className="liquid-glass liquid-glass--pill rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-[var(--sinapse-text-primary)]">{point.label}</p>
      <div className="mt-1.5 space-y-1 text-[var(--sinapse-text-secondary)]">
        <p className="flex items-center justify-between gap-4">
          <span>Horas líquidas:</span>
          <span className="font-mono font-semibold text-[var(--sinapse-accent)]">
            {point.netHours.toFixed(1)}h
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>Planejado:</span>
          <span className="font-mono text-[var(--sinapse-text-primary)]">
            {point.plannedHours.toFixed(1)}h
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>Questões:</span>
          <span className="font-mono text-[var(--sinapse-success)]">
            {point.questionsSolved} ({point.accuracyPercent}%)
          </span>
        </p>
      </div>
    </div>
  );
}

export function StudyTrendChart({ data }: StudyTrendChartProps) {
  if (data.length === 0 || data.every((p) => p.netHours === 0)) {
    return (
      <EmptyState
        compact
        icon={<BarChart3 className="h-5 w-5" />}
        title="Sem horas registradas neste período"
        description="Inicie uma sessão de estudo para acompanhar sua curva de evolução diária."
      />
    );
  }

  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="sinapseHoursFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B8A6FF" stopOpacity={0.42} />
              <stop offset="100%" stopColor="#B8A6FF" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--sinapse-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--sinapse-text-secondary)', fontSize: 11 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--sinapse-text-muted)', fontSize: 11 }}
            tickFormatter={(v: number) => `${v}h`}
          />
          <Tooltip content={<CustomTrendTooltip />} />
          <Area
            type="monotone"
            dataKey="plannedHours"
            stroke="var(--sinapse-border-strong)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="none"
          />
          <Area
            type="monotone"
            dataKey="netHours"
            stroke="var(--sinapse-accent)"
            strokeWidth={2.4}
            fill="url(#sinapseHoursFill)"
            activeDot={{ r: 5, fill: '#B8A6FF', stroke: '#09090B', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
