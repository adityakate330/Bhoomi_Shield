import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  Cell,
} from 'recharts';
import { Card } from '@/components/ui/Card';

const HIST_COLORS = ['#dc2626', '#ea580c', '#d97706', '#16a34a', '#14532d'];

export function DashboardCharts({ summary }) {
  if (!summary) return null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Claims by disaster over time */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Claims by Disaster Over Time
        </h3>
        <p className="mb-4 text-xs text-slate-500">Flood vs fire submissions grouped by month</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={summary.claims_over_time} margin={{ left: -16, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="flood" name="Flood" stackId="1" stroke="#0284c7" fill="#38bdf8" fillOpacity={0.45} />
              <Area type="monotone" dataKey="fire" name="Fire" stackId="1" stroke="#ea580c" fill="#fb923c" fillOpacity={0.45} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Score distribution histogram */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Evidence Completeness Score Distribution
        </h3>
        <p className="mb-4 text-xs text-slate-500">Number of claims across completeness tiers</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.score_distribution} margin={{ left: -16, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis dataKey="range" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="count" name="Claims" radius={[8, 8, 0, 0]}>
                {summary.score_distribution.map((entry, idx) => (
                  <Cell key={entry.range} fill={HIST_COLORS[idx % HIST_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Evidence source breakdown */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Evidence Source Coverage
        </h3>
        <p className="mb-4 text-xs text-slate-500">Claims supported by each corroborating layer</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.evidence_sources} layout="vertical" margin={{ left: 24, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="count" name="Claims covered" fill="#14532d" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Village-wise claims */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Top Villages by Claim Count
        </h3>
        <p className="mb-4 text-xs text-slate-500">Distribution across synthetic pilot villages</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.by_village} layout="vertical" margin={{ left: 32, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="village" width={135} tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="count" name="Claims" fill="#9c6633" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
