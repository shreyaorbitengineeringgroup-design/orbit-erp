import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Folder,
  BarChart2,
  Calendar,
  PieChart,
  ArrowRight,
  PlayCircle,
  Check,
  Layers,
  User,
  ChevronDown,
} from 'lucide-react';

type ModuleKey = 'employees' | 'projects' | 'pbvp' | 'timesheet' | 'reports';

const FEATURES: {
  key: ModuleKey;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'employees',
    title: 'Employees',
    desc: 'Manage employee records, roles, and access.',
    icon: Users,
  },
  {
    key: 'projects',
    title: 'Projects',
    desc: 'Create, assign, and track projects.',
    icon: Folder,
  },
  {
    key: 'pbvp',
    title: 'PBVP',
    desc: 'Set targets, evaluate performance, and manage variable incentives.',
    icon: BarChart2,
  },
  {
    key: 'timesheet',
    title: 'Timesheet',
    desc: 'Record daily work using a Google Sheets-style interface.',
    icon: Calendar,
  },
  {
    key: 'reports',
    title: 'Reports',
    desc: 'Access project, performance, and timesheet reports.',
    icon: PieChart,
  },
];

export default function LandingPage() {
  const [activeMod, setActiveMod] = useState<ModuleKey>('pbvp');
  const [autoCycle, setAutoCycle] = useState(true);
  const [modulesOpen, setModulesOpen] = useState(false);

  useEffect(() => {
    if (!autoCycle) return;
    const keys: ModuleKey[] = ['employees', 'projects', 'pbvp', 'timesheet', 'reports'];
    const timer = window.setInterval(() => {
      setActiveMod((prev) => keys[(keys.indexOf(prev) + 1) % keys.length]);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  const selectModule = (key: ModuleKey) => {
    setAutoCycle(false);
    setActiveMod(key);
  };

  const scrollTo = (id: string) => {
    setModulesOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#FAF8FF] via-[#F3EDFC] to-[#F7F4FC] text-slate-900">
      {/* Animated Abstract Lavender Glows */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.4, 0.55, 0.4] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-24 -top-24 h-[34rem] w-[34rem] rounded-full bg-purple-200/45 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.06, 1], x: [0, 15, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-24 top-36 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl"
      />

      <svg
        className="pointer-events-none absolute inset-x-0 top-[29rem] w-full opacity-75"
        viewBox="0 0 1440 240"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0,140 C360,220 620,40 960,120 C1200,175 1350,110 1440,90 L1440,240 L0,240 Z"
          fill="url(#welcomeWave)"
        />
        <defs>
          <linearGradient id="welcomeWave" x1="0" y1="0" x2="1440" y2="240" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="1" stopColor="#FAF8FF" stopOpacity="0.95" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-purple-100/70 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center shrink-0">
            <img src="/logo.png" alt="Logo" className="h-9 w-auto object-contain" />
          </Link>

          <nav className="relative hidden md:flex items-center gap-8 text-[13px] font-medium text-slate-700">
            <button onClick={() => scrollTo('features')} className="hover:text-violet-700 transition-colors">
              Features
            </button>

            <div className="relative">
              <button
                onClick={() => setModulesOpen(!modulesOpen)}
                className="inline-flex items-center gap-1 hover:text-violet-700 transition-colors"
              >
                <span>Modules</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${modulesOpen ? 'rotate-180' : ''}`} />
              </button>
              {modulesOpen && (
                <div className="absolute left-0 top-9 z-40 w-48 rounded-2xl border border-purple-100 bg-white p-1.5 shadow-xl">
                  {FEATURES.map((f) => {
                    const Icon = f.icon;
                    return (
                      <button
                        key={f.key}
                        onClick={() => {
                          selectModule(f.key);
                          scrollTo('features');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]"
                      >
                        <Icon className="h-3.5 w-3.5 text-violet-600" />
                        <span>{f.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button onClick={() => scrollTo('about')} className="hover:text-violet-700 transition-colors">
              About
            </button>
            <button onClick={() => scrollTo('contact')} className="hover:text-violet-700 transition-colors">
              Contact
            </button>
          </nav>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-purple-700 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-violet-700 hover:to-purple-800 hover:shadow-md"
          >
            <User className="h-3.5 w-3.5" />
            <span>Sign In</span>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 pb-12 pt-10 lg:grid-cols-12 lg:pt-14">
        {/* Left Side */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 space-y-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-[#EDE9FE]/85 px-3.5 py-1.5 text-xs font-semibold text-[#5B21B6]">
            <Layers className="h-3.5 w-3.5 text-violet-600" />
            <span>Workforce Management Suite</span>
          </div>

          <h1
            className="text-4xl font-bold leading-[1.12] tracking-tight text-[#1E1B4B] sm:text-5xl lg:text-[52px]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Manage Work.
            <br />
            Track Projects.
            <br />
            Drive{' '}
            <span className="relative inline-block bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent">
              Performance.
              <svg className="absolute -bottom-1.5 left-0 w-full" viewBox="0 0 220 12" fill="none">
                <path
                  d="M2 8 C60 2, 150 2, 218 7"
                  stroke="#9333EA"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </svg>
            </span>
          </h1>

          <p className="max-w-md text-[15px] leading-relaxed text-slate-600">
            A unified platform to manage employees, projects, performance (PBVP), and daily work with a simple, productive experience.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-purple-700 px-6 py-3 text-xs font-semibold text-white shadow-md shadow-purple-500/20 transition-all hover:from-violet-700 hover:to-purple-800 hover:shadow-lg"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              onClick={() => scrollTo('features')}
              className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/90 px-6 py-3 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-purple-300 hover:bg-white"
            >
              <PlayCircle className="h-4 w-4 text-violet-600" />
              <span>See How It Works</span>
            </button>
          </div>
        </motion.div>

        {/* Right Side: Interactive 3D Laptop Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative lg:col-span-7"
        >
          <div className="relative mx-auto max-w-2xl py-6 px-4">
            <div className="pointer-events-none absolute right-8 top-4 h-72 w-72 rounded-full bg-[#E9D5FF]/55 blur-xl" />

            {/* Decorative Lavender Plant */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -left-2 bottom-10 z-20 hidden sm:flex flex-col items-center"
            >
              <svg width="86" height="96" viewBox="0 0 86 96" fill="none">
                <path d="M43 84 C42 62, 34 42, 22 24" stroke="#7E22CE" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M43 84 C44 58, 48 34, 46 12" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M43 84 C48 64, 58 44, 68 28" stroke="#7E22CE" strokeWidth="2.5" strokeLinecap="round" />
                <ellipse cx="22" cy="24" rx="8" ry="14" transform="rotate(-28 22 24)" fill="#A855F7" fillOpacity="0.85" />
                <ellipse cx="46" cy="14" rx="8" ry="14" fill="#7C3AED" fillOpacity="0.9" />
                <ellipse cx="68" cy="28" rx="8" ry="14" transform="rotate(28 68 28)" fill="#C084FC" fillOpacity="0.85" />
                <ellipse cx="32" cy="48" rx="7" ry="12" transform="rotate(-35 32 48)" fill="#C084FC" fillOpacity="0.75" />
                <ellipse cx="56" cy="48" rx="7" ry="12" transform="rotate(35 56 48)" fill="#A855F7" fillOpacity="0.75" />
              </svg>
              <div className="h-12 w-14 rounded-b-xl rounded-t-sm border border-purple-100 bg-white shadow-md" />
            </motion.div>

            {/* Stacked Pastel Purple Notebooks */}
            <div className="pointer-events-none absolute -left-3 bottom-4 z-10 hidden sm:block space-y-1">
              <div className="h-3.5 w-24 rounded-md bg-gradient-to-r from-purple-300 to-violet-300 shadow-sm" />
              <div className="h-3.5 w-28 rounded-md bg-gradient-to-r from-purple-200 to-indigo-200 shadow-sm" />
            </div>

            {/* Interactive 3D Tilted Laptop */}
            <motion.div
              whileHover={{ rotateY: -2, rotateX: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="relative z-10 mx-auto max-w-lg"
            >
              <div
                className="rounded-2xl border-[6px] border-slate-900 bg-white p-3.5 shadow-[0_32px_70px_-15px_rgba(88,28,135,0.26)]"
                style={{ transform: 'perspective(1100px) rotateY(-5deg) rotateX(2deg)' }}
              >
                {/* Interactive Laptop Topbar */}
                <div className="mb-3 flex items-center justify-between border-b border-purple-100 pb-2">
                  <div className="flex items-center gap-2">
                    <img src="/logo.png" alt="" className="h-4 w-auto object-contain" />
                    <div className="flex gap-1">
                      {FEATURES.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => selectModule(f.key)}
                          className={`rounded-md px-2 py-0.5 text-[9px] font-semibold transition-all ${
                            activeMod === f.key
                              ? 'bg-[#EDE9FE] text-[#6D28D9]'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {f.title}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <span className="h-2 w-2 rounded-full bg-purple-200" />
                    <span className="h-2 w-2 rounded-full bg-violet-400" />
                  </div>
                </div>

                {/* Dynamic Switching Module Preview Inside Laptop */}
                <div className="h-48 overflow-hidden rounded-xl bg-[#FAF8FF] p-3">
                  <AnimatePresence mode="wait">
                    {activeMod === 'pbvp' && (
                      <motion.div
                        key="pbvp"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-2.5 h-full"
                      >
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="col-span-2 flex items-end gap-1.5 rounded-lg bg-white p-2.5 h-20 shadow-2xs">
                            {[38, 56, 48, 72, 85, 94].map((h, i) => (
                              <motion.div
                                key={i}
                                initial={{ height: 0 }}
                                animate={{ height: `${h}%` }}
                                transition={{ duration: 0.4, delay: i * 0.05 }}
                                className="flex-1 rounded-t-sm bg-gradient-to-t from-violet-600 to-purple-300"
                              />
                            ))}
                          </div>
                          <div className="flex flex-col items-center justify-center rounded-lg bg-white p-2 h-20 shadow-2xs">
                            <div className="h-10 w-10 rounded-full border-[5px] border-purple-200 border-t-violet-600 border-r-violet-500" />
                            <span className="mt-1 text-[9px] font-bold text-[#6D28D9]">KPI 100%</span>
                          </div>
                        </div>
                        <div className="space-y-1.5 rounded-lg bg-white p-2.5 shadow-2xs">
                          {['Task Completion · 30%', 'Work Quality · 25%', 'Deadline Achievement · 20%'].map((t) => (
                            <div key={t} className="flex items-center justify-between text-[10px]">
                              <div className="flex items-center gap-2 text-slate-700 font-medium">
                                <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-emerald-500 text-white">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                                <span>{t}</span>
                              </div>
                              <span className="rounded bg-[#EDE9FE] px-1.5 py-0.5 text-[9px] font-semibold text-[#6D28D9]">
                                Evaluated
                              </span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {activeMod === 'timesheet' && (
                      <motion.div
                        key="timesheet"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-lg border border-purple-100 bg-white overflow-hidden shadow-2xs"
                      >
                        <div className="grid grid-cols-5 bg-[#EDE9FE] px-2.5 py-1.5 text-[9px] font-semibold text-[#6D28D9]">
                          <span>A · Date</span>
                          <span>B · Project</span>
                          <span className="col-span-2">C · Task</span>
                          <span className="text-right">D · Hrs</span>
                        </div>
                        {[
                          { d: 'Mon', p: 'Portal', t: 'Sprint architecture', h: '8.00h' },
                          { d: 'Tue', p: 'Portal', t: 'Component tokens', h: '7.50h' },
                          { d: 'Wed', p: 'Sync', t: 'Review & QA pass', h: '8.00h' },
                          { d: 'Thu', p: 'Docs', t: 'API schema notes', h: '8.00h' },
                        ].map((row, idx) => (
                          <div key={idx} className="grid grid-cols-5 border-t border-slate-100 px-2.5 py-2 text-[9.5px] text-slate-700">
                            <span>{row.d}</span>
                            <span className="font-medium text-violet-700">{row.p}</span>
                            <span className="col-span-2 truncate">{row.t}</span>
                            <span className="text-right font-semibold text-[#6D28D9]">{row.h}</span>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeMod === 'employees' && (
                      <motion.div
                        key="employees"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-2"
                      >
                        {[
                          { id: 'ID-01', name: 'Maya Lin', dept: 'Design', role: 'Product Lead' },
                          { id: 'ID-02', name: 'Liam Brooks', dept: 'Platform', role: 'Systems Architect' },
                          { id: 'ID-03', name: 'Zara Noor', dept: 'Operations', role: 'Program Lead' },
                          { id: 'ID-04', name: 'Noah Kim', dept: 'Quality', role: 'QA Specialist' },
                        ].map((e) => (
                          <div key={e.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-[10px] shadow-2xs">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-[#EDE9FE] px-1.5 py-0.5 text-[9px] font-semibold text-[#6D28D9]">{e.id}</span>
                              <span className="font-semibold text-slate-800">{e.name}</span>
                            </div>
                            <span className="text-slate-500">{e.dept} · {e.role}</span>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeMod === 'projects' && (
                      <motion.div
                        key="projects"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-2.5"
                      >
                        {[
                          { name: 'Horizon Portal', status: 'Active', pct: 78 },
                          { name: 'Atlas Token Kit', status: 'Completed', pct: 100 },
                          { name: 'Nova Sync Engine', status: 'Planning', pct: 35 },
                        ].map((p) => (
                          <div key={p.name} className="rounded-lg bg-white p-2.5 shadow-2xs">
                            <div className="mb-1.5 flex items-center justify-between text-[10px]">
                              <span className="font-semibold text-slate-800">{p.name}</span>
                              <span className="rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[9px] font-semibold text-[#6D28D9]">{p.status}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-purple-100">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${p.pct}%` }}
                                transition={{ duration: 0.5 }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-400"
                              />
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeMod === 'reports' && (
                      <motion.div
                        key="reports"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="grid grid-cols-2 gap-2.5 h-full"
                      >
                        <div className="flex flex-col justify-between rounded-lg bg-white p-3 shadow-2xs">
                          <div className="text-[10px] font-semibold text-[#6D28D9]">PBVP Analytics</div>
                          <div className="text-lg font-bold text-slate-900">Independent</div>
                          <div className="text-[9px] text-slate-500">KPI scores &amp; incentive payouts</div>
                        </div>
                        <div className="flex flex-col justify-between rounded-lg bg-white p-3 shadow-2xs">
                          <div className="text-[10px] font-semibold text-[#6D28D9]">Timesheet Exports</div>
                          <div className="text-lg font-bold text-slate-900">Excel · PDF</div>
                          <div className="text-[9px] text-slate-500">Filter by employee, project, date</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Laptop Base */}
              <div
                className="mx-auto h-3 w-[95%] rounded-b-xl bg-gradient-to-b from-slate-200 to-slate-400 shadow-md"
                style={{ transform: 'perspective(1100px) rotateY(-5deg)' }}
              />
            </motion.div>

            {/* Minimal Office Mug + Pen */}
            <motion.div
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -right-1 bottom-6 z-20 hidden sm:flex items-end gap-2"
            >
              <div className="h-1.5 w-14 rotate-[-14deg] rounded-full bg-gradient-to-r from-slate-300 to-violet-400 shadow-xs" />
              <div className="relative flex h-12 w-11 items-center justify-center rounded-b-xl rounded-t-sm border border-purple-100 bg-white shadow-md">
                <img src="/logo.png" alt="" className="h-5 w-auto object-contain opacity-85" />
                <div className="absolute -right-2.5 top-2.5 h-5 w-2.5 rounded-r-full border-2 border-l-0 border-purple-200" />
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 5 Interactive Features Strip */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-10">
        <div className="grid grid-cols-1 gap-4 rounded-3xl bg-white/80 p-4 backdrop-blur-xs shadow-2xs sm:grid-cols-2 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-purple-200/70">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            const isActive = activeMod === feat.key;
            return (
              <motion.button
                key={feat.key}
                type="button"
                onClick={() => selectModule(feat.key)}
                whileHover={{ y: -3 }}
                className={`flex flex-col text-left rounded-2xl p-4 transition-all lg:rounded-none lg:first:rounded-l-2xl lg:last:rounded-r-2xl ${
                  isActive ? 'bg-[#EDE9FE]/55' : 'hover:bg-purple-50/50'
                }`}
              >
                <div
                  className={`mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    isActive ? 'bg-violet-600 text-white shadow-xs' : 'bg-[#EDE9FE] text-[#6D28D9]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{feat.desc}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Minimal About & Contact Footer */}
      <footer id="about" className="relative z-10 mx-auto max-w-7xl px-6 py-6">
        <div id="contact" className="flex flex-wrap items-center justify-between gap-4 border-t border-purple-200/60 pt-5 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Logo" className="h-5 w-auto object-contain" />
            <span>Workforce Management Suite</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="font-semibold text-violet-700 hover:underline">
              Sign In →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
