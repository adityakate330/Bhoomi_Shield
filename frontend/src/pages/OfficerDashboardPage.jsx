import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileStack,
  Gauge,
  AlertTriangle,
  Flag,
  Clock,
  Search,
  ArrowUpDown,
  ArrowRight,
  RotateCcw,
  Waves,
  Flame,
} from 'lucide-react';
import { api } from '@/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { RegionMap } from '@/components/map/RegionMap';
import { DashboardCharts } from '@/components/charts/DashboardCharts';
import { getScorePalette } from '@/lib/scoreUtils';
import { formatDate } from '@/lib/formatters';

const PAGE_SIZE = 8;

export default function OfficerDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [geoData, setGeoData] = useState(null);
  const [tableData, setTableData] = useState({ items: [], total: 0, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    district: 'all',
    village: 'all',
    disaster_type: 'all',
    status: 'all',
    min_score: '',
    max_score: '',
    sort_by: 'updated_at',
    sort_dir: 'desc',
    page: 1,
  });

  const loadSummaryAndGeo = useCallback(async () => {
    const [sum, geo] = await Promise.all([api.getDashboardSummary(), api.getParcelsGeoJson()]);
    setSummary(sum);
    setGeoData(geo);
  }, []);

  const loadClaims = useCallback(async (activeFilters) => {
    setTableLoading(true);
    try {
      const res = await api.listClaims({ ...activeFilters, page_size: PAGE_SIZE });
      setTableData(res);
    } finally {
      setTableLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadSummaryAndGeo(), loadClaims(filters)]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) {
      loadClaims(filters);
    }
  }, [filters, loading, loadClaims]);

  const updateFilter = (patch) => setFilters((prev) => ({ ...prev, ...patch, page: 1 }));

  const toggleSort = (col) =>
    setFilters((prev) => ({
      ...prev,
      sort_by: col,
      sort_dir: prev.sort_by === col && prev.sort_dir === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));

  const resetFilters = () =>
    setFilters({
      search: '',
      district: 'all',
      village: 'all',
      disaster_type: 'all',
      status: 'all',
      min_score: '',
      max_score: '',
      sort_by: 'updated_at',
      sort_dir: 'desc',
      page: 1,
    });

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="satellite">Government Officer Dashboard</Badge>}
        title="Disaster Claim Evidence Overview"
        subtitle="Prioritize dossiers by evidence completeness, inspect satellite layers, and surface inconsistencies. Final decisions remain with authorized authorities."
      />

      {/* KPIs */}
      {loading || !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Total Claims"
            value={summary.kpis.total_claims}
            helper={`${summary.kpis.flood_claims} flood • ${summary.kpis.fire_claims} fire`}
            icon={FileStack}
            accent="forest"
          />
          <StatCard
            label="Avg Completeness"
            value={`${summary.kpis.avg_score}/100`}
            helper="Across active dossiers"
            icon={Gauge}
            accent="satellite"
          />
          <StatCard
            label="High Uncertainty"
            value={summary.kpis.high_uncertainty}
            helper="Score <50 or 2+ gaps"
            icon={AlertTriangle}
            accent="amber"
          />
          <StatCard
            label="Flagged Inconsistencies"
            value={summary.kpis.flagged_inconsistencies}
            helper="Date/crop or device flag"
            icon={Flag}
            accent="red"
          />
          <StatCard
            label="Awaiting Review"
            value={summary.kpis.awaiting_review}
            helper="Submitted / in queue"
            icon={Clock}
            accent="wheat"
          />
        </div>
      )}

      {/* Filters bar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.search}
              onChange={(e) => updateFilter({ search: e.target.value })}
              placeholder="Search ID, farmer, village, survey..."
              aria-label="Search claims"
              className="w-full rounded-xl border border-soil-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-satellite-700 dark:bg-satellite-950"
            />
          </div>
          <select
            value={filters.district}
            onChange={(e) => updateFilter({ district: e.target.value, village: 'all' })}
            aria-label="Filter by district"
            className="rounded-xl border border-soil-200 bg-white px-3 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-950"
          >
            <option value="all">All Districts</option>
            {(summary?.filters.districts || []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={filters.disaster_type}
            onChange={(e) => updateFilter({ disaster_type: e.target.value })}
            aria-label="Filter by disaster type"
            className="rounded-xl border border-soil-200 bg-white px-3 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-950"
          >
            <option value="all">All Disasters</option>
            <option value="flood">Flood</option>
            <option value="fire">Fire</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => updateFilter({ status: e.target.value })}
            aria-label="Filter by status"
            className="rounded-xl border border-soil-200 bg-white px-3 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-950"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="needs_evidence">More Evidence Requested</option>
            <option value="forwarded_for_decision">Forwarded for Decision</option>
            <option value="draft">Draft</option>
          </select>
          <div className="flex items-center gap-2">
            <select
              value={filters.min_score === '' && filters.max_score === '' ? 'all' : `${filters.min_score}-${filters.max_score}`}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'all') updateFilter({ min_score: '', max_score: '' });
                else {
                  const [lo, hi] = v.split('-');
                  updateFilter({ min_score: lo, max_score: hi });
                }
              }}
              aria-label="Filter by score range"
              className="flex-1 rounded-xl border border-soil-200 bg-white px-3 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-950"
            >
              <option value="all">Any Score</option>
              <option value="75-100">High (75–100)</option>
              <option value="50-74">Medium (50–74)</option>
              <option value="0-49">Low (&lt;50)</option>
            </select>
            <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset filters" aria-label="Reset filters">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Regional Leaflet map */}
      {geoData && (
        <RegionMap
          parcels={geoData.parcels}
          sarFlood={geoData.sar_flood}
          firmsFire={geoData.firms_fire}
          selectedDistrict={filters.district}
        />
      )}

      {/* Sortable, paginated claims table */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soil-100 px-5 py-3.5 dark:border-satellite-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Claims Queue ({tableData.total} matching)
          </h2>
          <span className="text-xs text-slate-500">
            Page {tableData.page} of {tableData.total_pages}
          </span>
        </div>

        {tableLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : tableData.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No claims match the selected filters"
              description="Reset filters to view all seeded claims."
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-soil-50 text-[11px] uppercase tracking-wider text-soil-700 dark:bg-satellite-800/70 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('id')} className="inline-flex items-center gap-1 hover:text-forest-900">
                      Claim ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Farmer & Parcel</th>
                  <th className="px-4 py-3">Disaster</th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('disaster_date')} className="inline-flex items-center gap-1 hover:text-forest-900">
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort('score')} className="inline-flex items-center gap-1 hover:text-forest-900">
                      Completeness <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Flags</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soil-100 dark:divide-satellite-800">
                {tableData.items.map((c) => {
                  const pal = getScorePalette(c.evidence_completeness_score);
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-soil-50/70 dark:hover:bg-satellite-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-forest-900 dark:text-forest-400">
                        {c.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{c.farmer.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.farmer.village}, {c.farmer.district} • {c.parcel.survey_number}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 capitalize text-xs font-medium">
                          {c.disaster_type === 'flood' ? (
                            <Waves className="h-3.5 w-3.5 text-sky-600" />
                          ) : (
                            <Flame className="h-3.5 w-3.5 text-orange-600" />
                          )}
                          {c.disaster_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {formatDate(c.disaster_date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${pal.bg} ${pal.border} ${pal.text}`}
                        >
                          {c.evidence_completeness_score}/100
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {c.inconsistency_count > 0 && (
                            <Badge variant="red">{c.inconsistency_count} conflict</Badge>
                          )}
                          {c.uncertainty_count > 0 && (
                            <Badge variant="amber">{c.uncertainty_count} uncert.</Badge>
                          )}
                          {c.inconsistency_count === 0 && c.uncertainty_count === 0 && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/officer/claims/${c.id}`}>
                          <Button variant="secondary" size="sm">
                            Open <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-soil-100 px-5 py-3 text-xs dark:border-satellite-800">
          <Button
            variant="ghost"
            size="sm"
            disabled={filters.page <= 1}
            onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
          >
            Previous
          </Button>
          <span className="text-slate-500">
            Showing {tableData.items.length} of {tableData.total}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={filters.page >= tableData.total_pages}
            onClick={() => setFilters((p) => ({ ...p, page: Math.min(tableData.total_pages, p.page + 1) }))}
          >
            Next
          </Button>
        </div>
      </Card>

      {/* Analytics charts */}
      <DashboardCharts summary={summary} />

      <DisclaimerBanner />
    </div>
  );
}
