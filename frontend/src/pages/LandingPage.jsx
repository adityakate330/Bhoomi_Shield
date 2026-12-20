import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Satellite,
  ShieldCheck,
  Users,
  FileCheck2,
  QrCode,
  Waves,
  Flame,
  AlertTriangle,
  Sprout,
  Landmark,
  FileSearch,
  MapPin,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';

const STEPS = [
  {
    num: '01',
    icon: MapPin,
    title: 'Register Parcel & Disaster',
    desc: 'Farmer selects or outlines the affected plot on the map, declares crops grown, and attaches any surviving partial documents.',
  },
  {
    num: '02',
    icon: Satellite,
    title: 'Corroborate with Satellites',
    desc: 'Sentinel-2 NDVI crop history, Sentinel-1 SAR flood radar, and NASA FIRMS fire hotspots quantify pre/post change.',
  },
  {
    num: '03',
    icon: Users,
    title: 'Collect Community Attestations',
    desc: 'Independent neighbours and village officials submit signed, timestamped statements linked by SHA-256 hashes.',
  },
  {
    num: '04',
    icon: FileCheck2,
    title: 'Generate QR Claim Packet',
    desc: 'Transparent completeness score, missing-data disclosures, and downloadable PDF dossier ready for official review.',
  },
];

const FEATURES = [
  { icon: Satellite, title: 'Sentinel-2 NDVI Crop History', desc: 'Computes (NIR − Red) / (NIR + Red) across 12 months to spot pre-disaster cultivation and sudden drops.' },
  { icon: Waves, title: 'Sentinel-1 SAR Flood Layer', desc: 'Synthetic Aperture Radar (< -15.5 dB threshold) penetrates monsoon cloud cover to detect potential inundation.' },
  { icon: Flame, title: 'NASA FIRMS Fire Hotspots', desc: 'Haversine proximity & FRP-weighted matching of active thermal anomalies against parcel boundaries.' },
  { icon: Users, title: 'Multi-Party Attestations', desc: 'Combines neighbour witnesses and village officials while flagging same-device duplicates or crop conflicts.' },
  { icon: ShieldCheck, title: 'Tamper-Evident SHA-256 Chain', desc: 'Every claim event, upload, and attestation is cryptographically chained with UTC timestamps.' },
  { icon: QrCode, title: 'Public QR Integrity Check', desc: 'Anyone with the claim packet QR can verify integrity without exposing personal farmer data.' },
];

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="bg-topo">
      {/* Full-bleed 4K Earth-Observation Hero */}
      <section className="relative isolate overflow-hidden border-b border-satellite-800 bg-satellite-950 text-white">
        {/* 4K Background Image with cinematic gradient scrim */}
        <img
          src="/images/hero-earth-4k.jpg"
          alt="Satellite-perspective view of Indian agricultural patchwork farmlands at golden hour"
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-60 scale-[1.02]"
        />
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-satellite-950/90 via-satellite-900/75 to-forest-950/80"
          aria-hidden="true"
        />
        <div
          className="bg-sat-grid pointer-events-none absolute inset-0 -z-10 opacity-45"
          aria-hidden="true"
        />

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-wheat-300/35 bg-satellite-900/70 px-3.5 py-1.5 text-xs font-semibold text-wheat-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-forest-400" aria-hidden="true" />
                Earth Observation + Community Evidence Intelligence
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[3.5rem]">
                Reconstruct disaster claim evidence when paper records are{' '}
                <span className="bg-gradient-to-r from-wheat-200 via-wheat-100 to-forest-300 bg-clip-text text-transparent">
                  lost to floods or fire.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {t('app.tagline')}. Built for small and tenant farmers — uniting Sentinel-1/2
                imagery, parcel boundaries, and SHA-256 chained community attestations into
                transparent, QR-verifiable dossiers for government review.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login">
                  <Button variant="wheat" size="lg" className="font-semibold shadow-earth-lg">
                    Enter Platform
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/verify">
                  <Button
                    variant="satellite"
                    size="lg"
                    className="border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    {t('nav.verify')}
                  </Button>
                </Link>
                <Link to="/methodology">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="text-wheat-100 hover:bg-white/10 hover:text-white"
                  >
                    {t('nav.methodology')}
                  </Button>
                </Link>
              </div>

              <div className="mt-8 max-w-2xl rounded-2xl border border-amber-400/35 bg-satellite-950/75 p-3.5 text-xs leading-relaxed text-wheat-100 backdrop-blur-md">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <p>
                    <strong className="text-amber-300">Decision-Support Only:</strong> {t('disclaimer.full')}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Glassmorphism Satellite Parcel Telemetry Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.12 }}
              className="lg:col-span-5"
            >
              <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-satellite-900/75 p-6 text-slate-100 shadow-2xl backdrop-blur-xl">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-scan bg-gradient-to-b from-transparent via-forest-400/20 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-forest-400" />
                    <span className="font-mono text-[11px] uppercase tracking-wider text-wheat-200">
                      BS-2026-MH-001 • TELEMETRY
                    </span>
                  </div>
                  <Badge variant="forest">Completeness 90/100</Badge>
                </div>

                {/* Stylized parcel vector visualization */}
                <div className="relative my-5 flex h-52 items-center justify-center rounded-2xl border border-white/15 bg-satellite-950/80 p-4">
                  <svg viewBox="0 0 280 150" className="h-full w-full" aria-label="Stylized satellite parcel scan">
                    <defs>
                      <linearGradient id="floodGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
                        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.18" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M10 95 Q70 50 155 68 T270 40 L270 145 L10 145 Z"
                      fill="url(#floodGrad)"
                      stroke="#38bdf8"
                      strokeDasharray="4 4"
                      strokeWidth="1.2"
                    />
                    <polygon points="35,28 100,22 108,74 42,82" fill="#14532d" fillOpacity="0.35" stroke="#4ade80" strokeOpacity="0.45" strokeWidth="1" />
                    <polygon points="182,24 248,30 242,86 176,82" fill="#14532d" fillOpacity="0.35" stroke="#4ade80" strokeOpacity="0.45" strokeWidth="1" />
                    <polygon
                      points="96,42 184,36 178,108 92,114"
                      fill="#22c55e"
                      fillOpacity="0.28"
                      stroke="#f5e9c8"
                      strokeWidth="2.5"
                    />
                    <circle cx="138" cy="75" r="5" fill="#f5e9c8" />
                    <circle cx="138" cy="75" r="14" fill="none" stroke="#f5e9c8" strokeOpacity="0.55" className="origin-center animate-pulse-ring" />
                    <text x="102" y="132" fill="#f5e9c8" fontSize="10" fontFamily="monospace">
                      SAR overlap: ~88% est.
                    </text>
                  </svg>
                  <div className="absolute right-3 top-3 rounded-lg border border-white/15 bg-satellite-900/90 px-2.5 py-1 font-mono text-[10px] text-sky-300">
                    S1-SAR + S2-NDVI
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <p className="text-[10px] text-satellite-200">NDVI Drop</p>
                    <p className="mt-0.5 font-mono font-bold text-amber-300">-0.44</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <p className="text-[10px] text-satellite-200">Attestations</p>
                    <p className="mt-0.5 font-mono font-bold text-forest-300">2N + 1O</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <p className="text-[10px] text-satellite-200">Hash Chain</p>
                    <p className="mt-0.5 font-mono font-bold text-wheat-200">VALID</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Problem -> Solution story */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-amber-200/80 bg-wheat-50 p-6 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">The Problem</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
              When disasters strike, paperwork disappears first.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Floods and fires wash away or burn 7/12 extracts, sowing receipts, tenancy notes, and
              personal IDs. Smallholders and tenant farmers face long delays or claim rejections
              simply because physical documentation no longer exists.
            </p>
          </Card>

          <Card className="border-forest-200 bg-forest-50/70 p-6 dark:border-forest-800/70 dark:bg-forest-950/25">
            <div className="flex items-center gap-2 text-forest-800 dark:text-forest-300">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider">Our Solution</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Traceable, explainable evidence packets — not black-box decisions.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              BHOOMI-SHIELD triangulates multi-temporal satellite evidence, parcel geometry, and
              community attestations. It surfaces missing info, inconsistencies, and uncertainty so
              government officials can review faster and make fair, human-led decisions.
            </p>
          </Card>
        </div>
      </section>

      {/* How it works: 4 steps */}
      <section className="border-y border-soil-200/70 bg-white/75 py-16 dark:border-satellite-800 dark:bg-satellite-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <Badge variant="forest">How It Works</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold text-forest-950 dark:text-wheat-50">
              Four transparent steps from loss event to reviewable dossier
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.num} className="p-5 hover:shadow-earth-md">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-900 dark:bg-forest-900/45 dark:text-forest-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-sm font-bold text-soil-400">{s.num}</span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {s.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <Badge variant="satellite">Platform Capabilities</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold text-forest-950 dark:text-wheat-50">
            Built for evidentiary clarity and administrative trust
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="p-5 hover:shadow-earth-md">
                <Icon className="h-5 w-5 text-forest-700 dark:text-forest-400" aria-hidden="true" />
                <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {f.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Role entry strip */}
      <section className="relative overflow-hidden bg-satellite-900 py-14 text-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-wheat-50 sm:text-3xl">
                Explore BHOOMI-SHIELD by Role
              </h2>
              <p className="mt-1.5 text-sm text-satellite-200">
                Try the farmer claim wizard, witness attestation receipt flow, or officer evidence dashboard.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login">
                <Button variant="wheat" size="md">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                  Farmer Portal
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="satellite" size="md">
                  <Landmark className="h-4 w-4" aria-hidden="true" />
                  Witness / Official
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="primary" size="md">
                  <FileSearch className="h-4 w-4" aria-hidden="true" />
                  Officer Dashboard
                </Button>
              </Link>
            </div>
          </div>
          <div className="mt-8">
            <DisclaimerBanner />
          </div>
        </div>
      </section>
    </div>
  );
}
