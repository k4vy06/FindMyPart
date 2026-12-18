import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Cpu,
  Factory,
  MapPin,
  Search,
  ShoppingCart,
  Store,
} from 'lucide-react';
import {
  BearingIllustration,
  BrandLogo,
  IndustrialPartIcon,
} from '../components/BrandMark';

const STEPS = [
  {
    num: '1. CAPTURE',
    desc: 'Take a photograph of the required spare part.',
    icon: Camera,
    bg: 'bg-[#4169F5]',
  },
  {
    num: '2. IDENTIFY',
    desc: 'AI analyses the image and identifies the probable component.',
    icon: Cpu,
    bg: 'bg-[#F04487]',
  },
  {
    num: '3. DISCOVER',
    desc: 'Find nearby factories, dealers and suppliers with matching inventory.',
    icon: MapPin,
    bg: 'bg-[#2450D8]',
  },
  {
    num: '4. CONNECT',
    desc: 'Contact suppliers and send purchase requests.',
    icon: ShoppingCart,
    bg: 'bg-[#F04487]',
  },
];

const WHO_WE_SERVE = [
  {
    title: 'FACTORY TEAMS',
    desc: 'Find spare parts quickly and restart production.',
    icon: Factory,
    tint: 'bg-blue-50 text-[#2450D8]',
  },
  {
    title: 'SMEs',
    desc: 'Reduce downtime and discover locally available inventory.',
    icon: Building2,
    tint: 'bg-pink-50 text-[#F04487]',
  },
  {
    title: 'DEALERS AND SUPPLIERS',
    desc: 'Increase product visibility and attract industrial customers.',
    icon: Store,
    tint: 'bg-indigo-50 text-[#101C54]',
  },
];

const WHY_POINTS = [
  'AI-powered identification.',
  'Unique digital Part IDs.',
  'Nearby inventory discovery.',
  'Verified business profiles.',
  'Surplus inventory visibility.',
  'Faster industrial procurement.',
];

const INDUSTRIAL_OBJECTS = [
  { label: 'Ball Bearings', type: 'bearing' },
  { label: 'Industrial Sensors', type: 'sensor' },
  { label: 'Hydraulic Valves', type: 'valve' },
  { label: 'Mechanical Gears', type: 'gear' },
  { label: 'Conveyor Belts', type: 'conveyor' },
  { label: 'Industrial Motors', type: 'motor' },
];

export function LandingPage({ onEnterWorkspace, onOpenAuthModal, healthState }) {
  const isHealthy =
    healthState?.data?.backend === 'running' && healthState?.data?.database === 'connected';

  return (
    <div className="min-h-screen bg-[#101C54] text-[#101C54]">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#101C54] via-[#2450D8] to-[#4169F5] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 top-10 h-[28rem] w-[28rem] rounded-full bg-[#F04487]/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#4169F5]/40 blur-3xl"
        />

        <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-5 gap-4">
          <BrandLogo />

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-blue-100"
          >
            <a href="#home" className="hover:text-white transition-colors">
              Home
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#who-we-serve" className="hover:text-white transition-colors">
              For Factories
            </a>
            <a href="#who-we-serve" className="hover:text-white transition-colors">
              For Sellers
            </a>
            <button
              type="button"
              onClick={() => onEnterWorkspace('about')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#101C54] shadow-sm hover:bg-[#FFF3D6] transition-colors cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </header>

        <section
          id="home"
          className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-8 md:grid-cols-12"
        >
          <div className="md:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur-xs border border-white/15">
              <span
                className={`h-2 w-2 rounded-full ${
                  healthState.loading
                    ? 'bg-blue-300 animate-pulse'
                    : isHealthy
                    ? 'bg-emerald-400'
                    : 'bg-pink-400'
                }`}
              />
              {healthState.loading
                ? 'Checking live Flask API & SQLite...'
                : isHealthy
                ? 'Live API Connected • SQLite Online'
                : 'Backend Offline • UI Preview Mode'}
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.03] uppercase">
                FIND YOUR PART.
                <span className="block text-[#FFF3D6]">KEEP YOUR FACTORY RUNNING.</span>
              </h1>
              <p className="max-w-xl text-sm sm:text-base text-blue-100/95 leading-relaxed">
                AI-powered industrial spare-part discovery. Identify components, discover nearby
                inventory and connect with suppliers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onEnterWorkspace('find-part')}
                className="inline-flex items-center gap-2 rounded-full bg-[#F04487] px-7 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-xl hover:bg-[#d93676] transition-colors cursor-pointer"
              >
                <Search className="h-4 w-4" />
                FIND MY PART
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('suppliers')}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-7 py-3.5 text-sm font-bold tracking-wide text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                EXPLORE SUPPLIERS
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center">
            <div className="relative flex h-80 w-80 sm:h-96 sm:w-96 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-[3rem] rotate-12 bg-gradient-to-tr from-[#F04487] to-[#4169F5] opacity-80 shadow-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-8 rounded-full bg-[#101C54]/35 backdrop-blur-xs ring-1 ring-white/20"
              />
              <BearingIllustration showWorkers className="relative h-72 w-72 drop-shadow-2xl" />
            </div>
          </div>
        </section>
      </div>

      {/* Section 2: How It Works */}
      <section id="how-it-works" className="bg-[#FFF3D6] py-16 px-6">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#F04487]">
              4-Step Industrial Workflow
            </p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#101C54]">
              How <span className="text-[#2450D8]">FindMyPart</span> Works
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl bg-white p-6 text-center shadow-md border border-amber-200/70 space-y-3"
                >
                  <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-md ${step.bg}`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-base font-black text-[#101C54]">{step.num}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Who We Serve */}
      <section
        id="who-we-serve"
        className="bg-gradient-to-b from-[#2450D8] to-[#101C54] py-16 px-6 text-white"
      >
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#FFF3D6]">
              Industrial B2B Network
            </p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Who We Serve</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {WHO_WE_SERVE.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white p-7 text-center text-[#101C54] shadow-xl space-y-4"
                >
                  <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${card.tint}`}
                  >
                    <Icon className="h-8 w-8" />
                  </div>
                  <h3 className="text-base font-black tracking-wide">{card.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Why FindMyPart */}
      <section id="why-findmypart" className="bg-white py-16 px-6">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block rounded-full bg-[#FFF3D6] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#101C54]">
              Why FindMyPart
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#101C54]">
              Built to Eliminate Production Downtime
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Connect factory maintenance teams directly with nearby MIDC &amp; MIHAN stockists,
              manufacturers, and repair specialists.
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {WHY_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-xs sm:text-sm font-bold text-[#101C54] border border-slate-100"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F04487]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onEnterWorkspace('about')}
                className="inline-flex items-center gap-2 rounded-full bg-[#101C54] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md hover:bg-[#2450D8] transition-colors cursor-pointer"
              >
                View About Us
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {INDUSTRIAL_OBJECTS.map((obj) => (
              <div
                key={obj.label}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-[#FFF3D6]/55 p-5 text-center shadow-xs space-y-2.5"
              >
                {obj.type === 'bearing' ? (
                  <BearingIllustration className="h-12 w-12" />
                ) : (
                  <IndustrialPartIcon type={obj.type} className="h-12 w-12" />
                )}
                <span className="text-xs font-extrabold text-[#101C54]">{obj.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Call To Action */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#101C54] via-[#2450D8] to-[#4169F5] py-16 px-6 text-center text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#F04487]/35 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight uppercase">
            THE PART YOU NEED MIGHT ALREADY BE NEAR YOU.
          </h2>
          <div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('find-part')}
              className="inline-flex items-center gap-2 rounded-full bg-[#F04487] px-8 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-xl hover:bg-[#d93676] transition-colors cursor-pointer"
            >
              FIND MY PART
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
