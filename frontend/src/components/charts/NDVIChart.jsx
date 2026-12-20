import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function NDVIChart({ series = [], disasterDate }) {
  const monthIdx = disasterDate ? Math.max(0, Math.min(11, Number(disasterDate.slice(5, 7)) - 1)) : -1;
  const disasterMonth = monthIdx >= 0 ? MONTH_NAMES[monthIdx] : null;
  const cloudGap = series.find((p) => p.ndvi === null);

  return (
    <div className="space-y-2">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 16, right: 16, left: -12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #e3cdb1',
                fontSize: '12px',
              }}
              formatter={(value, name) => [
                value === null ? 'Cloud gap' : value,
                name === 'ndvi' ? 'Parcel NDVI' : '5-yr Baseline',
              ]}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            {disasterMonth && (
              <ReferenceLine
                x={disasterMonth}
                stroke="#dc2626"
                strokeWidth={2}
                strokeDasharray="4 4"
                label={{
                  value: 'Disaster',
                  position: 'top',
                  fill: '#dc2626',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
            )}
            <Line
              type="monotone"
              dataKey="baseline"
              name="Historical Baseline"
              stroke="#9c6633"
              strokeDasharray="5 5"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="ndvi"
              name="Parcel NDVI (Sentinel-2)"
              stroke="#14532d"
              strokeWidth={3}
              connectNulls={false}
              dot={{ r: 4, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Values range from 0.0 (bare/water) to 1.0 (dense healthy crop). Source: synthetic Sentinel-2 L2A.</span>
        {cloudGap && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900 dark:bg-amber-900/35 dark:text-amber-200">
            Optical cloud gap in {cloudGap.month} ({cloudGap.cloud_cover_pct}% cloud)
          </span>
        )}
      </div>
    </div>
  );
}
