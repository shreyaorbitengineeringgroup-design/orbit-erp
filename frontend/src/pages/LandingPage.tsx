import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Folder,
  BarChart2,
  Calendar,
  PieChart,
  ArrowRight,
  PlayCircle,
  CheckCircle2,
  Layers,
  User,
} from 'lucide-react';

const FEATURES = [
  {
    title: 'Employees',
    desc: 'Manage employee data, roles, and access effortlessly.',
    icon: Users,
  },
  {
    title: 'Projects',
    desc: 'Create, assign, and track projects with your team.',
    icon: Folder,
  },
  {
    title: 'PBVP',
    desc: 'Set targets, evaluate performance, and manage variable incentives.',
    icon: BarChart2,
  },
  {
    title: 'Timesheet',
    desc: 'Log daily work using a Google Sheets-style spreadsheet interface.',
    icon: Calendar,
  },
  {
    title: 'Reports',
    desc: 'Access project, performance, and timesheet reports.',
    icon: PieChart,
  },
];

export default function LandingPage() {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#FAF8FF] via-[#F6F3FF] to-[#EFEAFC] text-slate-900">
      {/* Abstract Lavender Background Waves */}
      <div className="pointer-events-none absolute -right-32 -top-24 h-[34rem] w-[34rem] rounded-full bg-purple-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 top-40 h-96 w-96 rounded-full bg-violet-200/35 blur-3xl" />
      <svg
        className="pointer-events-none absolute inset-x-0 top-[28rem] w-full opacity-55"
        viewBox="0 0 1440 320"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0,192 C320,280 540,90 880,170 C1140,230 1320,140 1440,120 L1440,320 L0,320 Z"
          fill="url(#lavenderWave)"
        />
        <defs>
          <linearGradient id="lavenderWave" x1="0" y1="0" x2="1440" y2="320" gradientUnits="userSpaceOnUse">
            <stop stopColor="#EDE9FE" stopOpacity="0.6" />
            <stop offset="1" stopColor="#DDD6FE" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-purple-100/80 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center shrink-0">
            <img src="/logo.png" alt="Logo" className="h-9 w-auto object-contain" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-slate-700">
            <button onClick={() => scrollTo('features')} className="hover:text-violet-700 transition-colors">
              Features
            </button>
            <button onClick={() => scrollTo('features')} className="hover:text-violet-700 transition-colors">
              Modules
            </button>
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
      <section className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-16 pt-12 lg:grid-cols-12 lg:pt-16">
        {/* Left Side */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-[#EDE9FE]/80 px-3.5 py-1.5 text-xs font-semibold text-[#5B21B6]">
            <Layers className="h-3.5 w-3.5 text-violet-600" />
            <span>Workforce Management Suite</span>
          </div>

          <h1
            className="text-4xl font-bold leading-[1.12] tracking-tight text-[#1E1B4B] sm:text-5xl lg:text-[54px]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Manage Work.
            <br />
            Track Projects.
            <br />
            Drive{' '}
            <span className="relative inline-block bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent">
              Performance.
              <svg
                className="absolute -bottom-1.5 left-0 w-full"
                viewBox="0 0 220 12"
                fill="none"
              >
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

          <p className="max-w-lg text-[15px] leading-relaxed text-slate-600">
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

        {/* Right Side: Stylized 3D Laptop Preview + Floating Widgets */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative lg:col-span-6"
        >
          <div className="relative mx-auto max-w-xl py-6">
            {/* Soft glow behind laptop */}
            <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-purple-300/35 via-violet-200/40 to-indigo-200/30 blur-2xl" />

            {/* 3D Tilted Laptop Screen */}
            <div
              className="relative rounded-2xl border-[6px] border-slate-900 bg-white p-3 shadow-[0_30px_70px_-15px_rgba(88,28,135,0.28)]"
              style={{ transform: 'perspective(1100px) rotateY(-6deg) rotateX(2deg)' }}
            >
              {/* Mock App Topbar */}
              <div className="mb-3 flex items-center justify-between border-b border-purple-100 pb-2">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="" className="h-4 w-auto object-contain" />
                  <div className="flex gap-2 text-[9px] font-medium text-slate-500">
                    <span className="text-violet-700 font-semibold">Employees</span>
                    <span>Projects</span>
                    <span>PBVP</span>
                    <span>Timesheet</span>
                    <span>Reports</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-purple-200" />
                  <span className="h-2 w-2 rounded-full bg-purple-300" />
                </div>
              </div>

              {/* Mock Spreadsheet Preview */}
              <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="h-2.5 w-24 rounded-full bg-purple-200/80" />
                  <div className="h-2.5 w-12 rounded-full bg-violet-400/70" />
                </div>
                <div className="space-y-1.5">
                  {[
                    { w1: 'w-20', w2: 'w-28', pill: 'bg-emerald-100 text-emerald-700' },
                    { w1: 'w-24', w2: 'w-24', pill: 'bg-violet-100 text-violet-700' },
                    { w1: 'w-16', w2: 'w-32', pill: 'bg-purple-100 text-purple-700' },
                    { w1: 'w-20', w2: 'w-24', pill: 'bg-amber-100 text-amber-700' },
                  ].map((r, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-2 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded border border-purple-200" />
                        <span className={`h-2 ${r.w1} rounded-full bg-slate-200`} />
                        <span className={`h-2 ${r.w2} rounded-full bg-purple-100`} />
                      </div>
                      <span className={`h-2.5 w-10 rounded-full ${r.pill}`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Laptop Base */}
            <div
              className="mx-auto h-3 w-[94%] rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-md"
              style={{ transform: 'perspective(1100px) rotateY(-6deg)' }}
            />

            {/* Floating Task Checklist Card (Left) */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-2 bottom-10 w-44 rounded-2xl border border-purple-100 bg-white/95 p-3 shadow-lg backdrop-blur-sm sm:left-0"
            >
              <div className="space-y-2">
                {['Project Targets', 'PBVP Review', 'Sheet Saved'].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Floating Performance Chart Card (Right) */}
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-2 top-8 w-44 rounded-2xl border border-purple-100 bg-white/95 p-3 shadow-lg backdrop-blur-sm sm:right-0"
            >
              <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-slate-600">
                <span>Performance</span>
                <span className="text-violet-600">+18%</span>
              </div>
              <div className="flex items-end gap-1.5 h-12">
                {[38, 55, 48, 72, 64, 90].map((h, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${h}%` }}
                    className="flex-1 rounded-t-md bg-gradient-to-t from-violet-600 to-purple-300"
                  />
                ))}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 5 Feature Cards */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="flex flex-col rounded-2xl border border-purple-100/90 bg-white/90 p-5 shadow-sm backdrop-blur-xs transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Clean About & Contact Footer */}
      <footer id="about" className="relative z-10 mx-auto mt-6 max-w-7xl border-t border-purple-200/60 px-6 py-8">
        <div id="contact" className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Logo" className="h-6 w-auto object-contain" />
            <span>Independent PBVP &amp; Google Sheets-Style Timesheet Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <span>support@company.local</span>
            <Link to="/login" className="font-semibold text-violet-700 hover:underline">
              Employee &amp; Admin Sign In →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
