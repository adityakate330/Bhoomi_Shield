import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sprout, Users, Landmark, ShieldCheck, ArrowRight, Database } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth, DEMO_USERS } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ROLES, ROLE_META } from '@/lib/constants';
import { Badge } from '@/components/ui/Badge';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';

const ROLE_CARDS = [
  {
    role: ROLES.FARMER,
    icon: Sprout,
    description:
      'Register flood or fire claim drafts with the 7-step wizard, draw parcels on the map, attach surviving docs, and track evidence status.',
    highlight: '7-step wizard + My Claims',
  },
  {
    role: ROLES.WITNESS,
    icon: Users,
    description:
      'Submit neighbour witness statements with crop observations, confidence level, optional geotag, and receive a SHA-256 hash receipt.',
    highlight: 'Community attestation form',
  },
  {
    role: ROLES.OFFICIAL,
    icon: Landmark,
    description:
      'Talathi / Patwari / Gaon Burah portal for submitting field-visit attestations weighted higher inside the evidence scoring engine.',
    highlight: 'Higher-weight official record',
  },
  {
    role: ROLES.OFFICER,
    icon: ShieldCheck,
    description:
      'Full review dashboard with KPIs, region map, analytics charts, NDVI/SAR review screen, remarks log, and PDF dossier downloads.',
    highlight: 'Hero review screen + map',
  },
];

export default function LoginPage() {
  const { t } = useTranslation();
  const { loginAs } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSelectRole = (role) => {
    const user = loginAs(role);
    toast.success(`Signed in as ${t(`roles.${role}`)}`, `${user.name} • ${user.district}`);
    navigate(ROLE_META[role]?.homePath || '/', { replace: true });
  };

  return (
    <div className="relative isolate min-h-[calc(100vh-10rem)] overflow-hidden bg-satellite-950 py-12 text-white">
      <img
        src="/images/hero-earth-4k.jpg"
        alt="Orbital satellite view of agricultural terrain"
        className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-40"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-satellite-950/90 via-satellite-900/80 to-forest-950/90"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <Badge variant="wheat" className="mb-3">
            <Database className="h-3 w-3" aria-hidden="true" />
            Role-Based Access
          </Badge>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Choose your workspace role
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200">
            Select any persona below to enter directly with realistic synthetic demo data or live FastAPI persistence.
          </p>
          {location.state?.wrongRole && (
            <p className="mt-3 inline-block rounded-xl border border-amber-400/50 bg-amber-950/70 px-4 py-2 text-xs font-semibold text-amber-200">
              Please switch to an authorized role to open that screen.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ROLE_CARDS.map(({ role, icon: Icon, description, highlight }, idx) => {
            const sample = DEMO_USERS[role];
            return (
              <motion.button
                key={role}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                onClick={() => handleSelectRole(role)}
                className="group rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-400"
              >
                <div className="flex h-full flex-col rounded-2xl border border-white/15 bg-satellite-900/75 p-6 backdrop-blur-xl transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-wheat-300/60 group-hover:bg-satellite-900/90 group-hover:shadow-2xl">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-500/20 text-forest-300 ring-1 ring-forest-400/30">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-wheat-200"
                      aria-hidden="true"
                    />
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-white">
                    {t(`roles.${role}`)}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-wheat-200">
                    {sample.name} • {sample.designation}
                  </p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                    {description}
                  </p>
                  <div className="mt-4 border-t border-white/10 pt-3">
                    <Badge variant="wheat">{highlight}</Badge>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-8">
          <DisclaimerBanner />
        </div>
      </div>
    </div>
  );
}
