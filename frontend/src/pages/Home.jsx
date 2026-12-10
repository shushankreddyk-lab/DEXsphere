import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Lock, ArrowRight, CheckCircle2, Sparkles, Radio,
  Cpu, ShieldCheck, Code2, Award, Send
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../hooks/useProjects';

const FALLBACK_LIVE_ACTIONS = [
  {
    id: 'la-1',
    status: 'LIVE NOW',
    title: 'DEX Duel 2027 — Round 1: AI Arena Registrations Open',
    description: 'Hosted with Unstop. Claim your DEXSPHERE ID to unlock registration.',
    action_url: '#events-arena',
  },
];

const FALLBACK_OPPORTUNITIES = [
  {
    id: 'opp-1',
    title: 'DEX Duel 2027 — Round 1: AI Arena',
    category: 'Competitions',
    status_label: 'Registrations Open',
    is_featured: true,
    description: 'Timed assessment on applied AI reasoning, RAG architectures, prompt precision, and ML workflows.',
    deadline: '2027-01-06',
    format_summary: 'Online • Individual • +100 XP & Verified Badge',
    apply_url: 'https://tinyurl.com/UnstopDEXsphere',
    min_year: 0,
    required_track: 'Any',
    min_xp: 0,
  },
  {
    id: 'opp-2',
    title: 'DEX Duel 2027 — Round 2: Code Sprint',
    category: 'Hackathons',
    status_label: 'Upcoming',
    is_featured: false,
    description: 'High-velocity algorithmic coding and system implementation round for top Round 1 qualifiers.',
    deadline: '2027-01-10',
    format_summary: 'Online • Top Qualifiers • Prize Pool + Winner Badge',
    apply_url: 'https://tinyurl.com/UnstopDEXsphere',
    min_year: 0,
    required_track: 'Any',
    min_xp: 100,
  },
  {
    id: 'opp-3',
    title: 'Enterprise RAG & Web Crypto Workshop',
    category: 'Workshops',
    status_label: 'Live Now',
    is_featured: false,
    description: 'Hands-on build session covering vector embeddings, AES-GCM 256 E2EE, and Supabase RLS.',
    deadline: '2026-12-20',
    format_summary: 'Live Lab • 90 Mins • +50 XP',
    apply_url: 'https://tinyurl.com/UnstopDEXsphere',
    min_year: 0,
    required_track: 'Any',
    min_xp: 0,
  },
];

const QUIZ_QUESTIONS = [
  {
    q: 'In a RAG pipeline, what is the primary purpose of vector embeddings?',
    options: [
      'Compressing images into PNGs',
      'Mapping text into semantic vector space for similarity retrieval',
      'Encrypting database passwords',
    ],
    answer: 1,
  },
  {
    q: 'What is the worst-case time complexity of binary search on a sorted array of size n?',
    options: ['O(n)', 'O(log n)', 'O(n log n)'],
    answer: 1,
  },
  {
    q: 'Why does AES-GCM require a unique 96-bit IV for every encryption?',
    options: [
      'Reusing an IV with the same key compromises confidentiality and authentication',
      'It makes the Base64 string shorter',
      'It is only required for RSA keys',
    ],
    answer: 0,
  },
];

const AGENCY_SERVICES = [
  {
    id: 'ag-1',
    category: 'Document & RAG Engines',
    title: 'Enterprise Document & RAG Engines',
    desc: 'Custom semantic search, citation-grounded Q&A, and PDF/knowledge-base pipelines.',
  },
  {
    id: 'ag-2',
    category: 'Campus & Ops Portals',
    title: 'Campus & Operations Portals',
    desc: 'Role-gated student dashboards, attendance/event workflows, and verified credentialing.',
  },
  {
    id: 'ag-3',
    category: '7-Day Rapid MVPs',
    title: '7-Day Rapid MVPs',
    desc: 'Production-grade Vite + React + Supabase MVPs shipped in a single focused sprint.',
  },
  {
    id: 'ag-4',
    category: 'Competition Infrastructure',
    title: 'Competition & Arena Infrastructure',
    desc: 'Automated eligibility engines, live leaderboards, and tamper-evident participant passes.',
  },
];

export default function Home() {
  const { user, profile, studentId, openAuthModal, openOnboarding } = useAuth();
  const { projects: publicSquads } = useProjects(4);
  const [showDuelBanner, setShowDuelBanner] = useState(true);
  const [liveActions, setLiveActions] = useState(FALLBACK_LIVE_ACTIONS);
  const [opportunities, setOpportunities] = useState(FALLBACK_OPPORTUNITIES);
  const [categoryFilter, setCategoryFilter] = useState('All Events');
  const [agencyFilter, setAgencyFilter] = useState('All');
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [streakCount, setStreakCount] = useState(0);
  const [miniGameSolved, setMiniGameSolved] = useState(false);

  // Guild / Project Intake state
  const [intakeType, setIntakeType] = useState('Project Build Request');
  const [intakeTitle, setIntakeTitle] = useState('');
  const [intakeDetails, setIntakeDetails] = useState('');
  const [intakeSent, setIntakeSent] = useState(false);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase
        .from('live_actions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          if (data && data.length > 0) setLiveActions(data);
        });

      supabase
        .from('opportunities')
        .select('*')
        .order('deadline', { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) setOpportunities(data);
        });
    }
  }, []);

  const featuredEvent = opportunities.find((o) => o.is_featured) || opportunities[0];

  useEffect(() => {
    const targetDate = featuredEvent?.deadline
      ? new Date(`${featuredEvent.deadline}T09:00:00+05:30`).getTime()
      : new Date('2027-01-06T09:00:00+05:30').getTime();

    const timer = setInterval(() => {
      const diff = Math.max(0, targetDate - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [featuredEvent?.deadline]);

  const filteredOpps =
    categoryFilter === 'All Events'
      ? opportunities
      : opportunities.filter((o) => o.category === categoryFilter || `${o.category}s` === categoryFilter);

  const filteredAgency =
    agencyFilter === 'All'
      ? AGENCY_SERVICES
      : AGENCY_SERVICES.filter((s) => s.category === agencyFilter);

  const quizScore = QUIZ_QUESTIONS.reduce(
    (acc, item, idx) => (quizAnswers[idx] === item.answer ? acc + 1 : acc),
    0
  );

  function handleIntakeSubmit(e) {
    e.preventDefault();
    setIntakeSent(true);
    setIntakeTitle('');
    setIntakeDetails('');
    setTimeout(() => setIntakeSent(false), 4000);
  }

  return (
    <div className="bg-white text-slate-900">
      {/* Dismissible DEX Duel 2027 Banner */}
      {showDuelBanner && (
        <div className="bg-indigo-600 px-4 py-2 text-xs text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span>
              <strong>DEX Duel 2027</strong> — Round 1: AI Arena starts <strong>January 6, 2027</strong>. Claim your DEX ID to compete!
            </span>
            <button
              type="button"
              onClick={() => setShowDuelBanner(false)}
              className="rounded px-2 py-0.5 text-white/80 hover:bg-indigo-700 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 1. Live Announcement Bar */}
      {liveActions.length > 0 && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">
                <Radio className="h-3 w-3" />
                {liveActions[0].status}
              </span>
              <span className="font-medium text-slate-800">{liveActions[0].title}</span>
            </div>
            <a href="#events-arena" className="font-semibold text-indigo-600 hover:underline">
              Explore Events Hub →
            </a>
          </div>
        </div>
      )}

      {/* 2. Ecosystem-First Hero */}
      <section id="ecosystem" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            DEXSPHERE Ecosystem
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Where Student Builders <span className="text-indigo-600">Compete, Ship, and Verify</span>.
          </h1>
          <p className="mt-4 text-lg text-slate-600 leading-relaxed">
            An enterprise-grade student developer ecosystem uniting a multi-event tech arena,
            a rapid student dev studio, and cryptographically signed Student IDs.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              profile ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Open My ID Lab
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  onClick={openOnboarding}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Create Your DEX ID
                  <ArrowRight className="h-4 w-4" />
                </button>
              )
            ) : (
              <button
                onClick={() => openAuthModal(null)}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Claim Your DEX ID
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <a
              href="#events-arena"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Events & Arena
            </a>
          </div>
        </div>

        {/* Four-Stream Pan-India Positioning */}
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Cpu,
              title: 'AI & Engineering',
              desc: 'Applied AI, prompt engineering, and full-stack/algorithmic sprints (AI Arena & Code Sprint).',
            },
            {
              icon: Code2,
              title: 'Product, Business & Strategy',
              desc: 'Case challenges, no-code/AI product pitching, and campus startup challenges for BBA/B.Com/MBA.',
            },
            {
              icon: Sparkles,
              title: 'Design & Creator',
              desc: 'UI/UX sprints, brand storytelling, and AI-assisted media challenges for design & arts students.',
            },
            {
              icon: ShieldCheck,
              title: 'Open Innovation',
              desc: 'Cross-functional problem solving where non-coders team up with developers across the world.',
            },
          ].map((p) => (
            <div
              key={p.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:shadow-md"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <p.icon className="h-5 w-5" />
              </div>
              <h2 className="font-bold text-slate-900 text-sm">{p.title}</h2>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>

        {/* Enterprise Trust & Architecture Strip */}
        <div className="mt-10 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-4">
          {[
            { label: 'Unique ID Space', val: '852B+' },
            { label: 'Client E2EE', val: 'AES-GCM 256' },
            { label: 'ID Signatures', val: 'HMAC-SHA256' },
            { label: 'Public Verify', val: 'Zero-PII' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="font-mono-crypto text-lg font-bold text-slate-900">{stat.val}</div>
              <div className="text-xs font-medium text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Multi-Event & Arena Hub */}
      <section id="events-arena" className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
          {/* Featured Event Spotlight */}
          {featuredEvent && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-700">
                    Featured Event
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                    {featuredEvent.status_label || 'Registrations Open'}
                  </span>
                </div>
                <h2 className="text-3xl font-bold text-slate-900">{featuredEvent.title}</h2>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{featuredEvent.description}</p>
                <div className="mt-4 text-xs font-medium text-slate-500">
                  Schedule: <span className="text-slate-800">{featuredEvent.deadline}</span> •{' '}
                  {featuredEvent.format_summary || 'Online Competition'}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  {user ? (
                    profile ? (
                      <Link
                        to="/dashboard"
                        className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Register in ID Lab
                      </Link>
                    ) : (
                      <button
                        onClick={openOnboarding}
                        className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Create DEX ID to Register
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => openAuthModal(featuredEvent)}
                      className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      Sign in to Register
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Live Countdown
                </div>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Days', val: countdown.days },
                    { label: 'Hours', val: countdown.hours },
                    { label: 'Mins', val: countdown.mins },
                    { label: 'Secs', val: countdown.secs },
                  ].map((c) => (
                    <div key={c.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                      <div className="font-mono-crypto text-2xl font-bold text-slate-900">{c.val}</div>
                      <div className="text-xs text-slate-500">{c.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Category Filter Tabs + Dynamic Event Cards */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h3 className="text-2xl font-bold text-slate-900">Events & Arena Schedule</h3>
              <div className="flex flex-wrap gap-2">
                {['All Events', 'Competitions', 'Workshops', 'Hackathons'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      categoryFilter === cat
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {filteredOpps.map((opp) => (
                <div key={opp.id} className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {opp.category}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {opp.status_label || 'Upcoming'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900">{opp.title}</h4>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{opp.description}</p>
                    <div className="mt-4 space-y-1 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Date: {opp.deadline}</span>
                      </div>
                      <div>{opp.format_summary || `Track: ${opp.required_track} • Min XP: ${opp.min_xp}`}</div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    {user ? (
                      profile ? (
                        <Link
                          to="/dashboard"
                          className="w-full inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Register with DEX ID
                        </Link>
                      ) : (
                        <button
                          onClick={openOnboarding}
                          className="w-full inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Create DEX ID to Register
                        </button>
                      )
                    ) : (
                      <button
                        onClick={() => openAuthModal(opp)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        Sign in to Register
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Open Squads Preview */}
          {publicSquads.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Open Hackathon Squads</h3>
                <span className="text-xs text-slate-500">Sign in to request to join</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {publicSquads.map((sq) => (
                  <div key={sq.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {sq.needed_track}
                    </span>
                    <h4 className="mt-2 font-bold text-slate-900 text-sm">{sq.title}</h4>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{sq.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Builder Arena Warmup Quiz */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900">Builder Arena Warmup Quiz</h3>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                Awards Verified Warmup Badge
              </span>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {QUIZ_QUESTIONS.map((item, qIdx) => (
                <div key={qIdx} className="text-xs">
                  <p className="font-semibold text-slate-800 mb-2">
                    {qIdx + 1}. {item.q}
                  </p>
                  <div className="space-y-1.5">
                    {item.options.map((opt, oIdx) => (
                      <label key={oIdx} className="flex items-start gap-2 text-slate-600 cursor-pointer">
                        <input
                          type="radio"
                          name={`quiz-${qIdx}`}
                          checked={quizAnswers[qIdx] === oIdx}
                          onChange={() => setQuizAnswers({ ...quizAnswers, [qIdx]: oIdx })}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-4">
              <button
                onClick={() => setQuizSubmitted(true)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Verify Quiz & Claim Badge
              </button>
              {quizSubmitted && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" />
                  Score: {quizScore}/{QUIZ_QUESTIONS.length} — Badge synced to {studentId?.dex_id || 'your DEX ID on sign-in'}
                </span>
              )}
            </div>
          </div>

          {/* Interactive Builder Mini-Game: Pattern & Logic Sprint */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                Mini-Game • +25 Bonus XP
              </span>
              <h3 className="mt-2 font-bold text-slate-900 text-sm">
                Quick Logic Sprint: What is the next number in the binary-doubling sequence 2, 4, 8, 16, ...?
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Solve daily micro-challenges to boost your XP and unlock higher-tier opportunities.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {[24, 32, 64].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (num === 32) {
                      setMiniGameSolved(true);
                      setStreakCount((s) => s + 1);
                    }
                  }}
                  className={`rounded-lg px-3.5 py-2 font-mono-crypto text-xs font-bold transition ${
                    miniGameSolved && num === 32
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              ))}
              {miniGameSolved && (
                <span className="text-xs font-semibold text-emerald-700 ml-2">
                  +25 XP! (Streak: {streakCount})
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Student Dev Agency Showcase & Guild Intake */}
      <section id="dev-agency" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Student Dev Agency Showcase</h2>
            <p className="text-sm text-slate-600">
              Production engineering by verified DEXSPHERE builders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', 'Document & RAG Engines', 'Campus & Ops Portals', '7-Day Rapid MVPs', 'Competition Infrastructure'].map((cat) => (
              <button
                key={cat}
                onClick={() => setAgencyFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  agencyFilter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {filteredAgency.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-[11px] font-semibold text-indigo-600">{s.category}</span>
              <h3 className="mt-1 font-bold text-slate-900 text-sm">{s.title}</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Project & Builder Guild Intake */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
          <div className="max-w-2xl">
            <h3 className="text-lg font-bold text-slate-900">Project & Builder Guild Intake</h3>
            <p className="mt-1 text-xs text-slate-600">
              Submit a build request, guild application, or campus partnership inquiry.
              {studentId?.dex_id && (
                <span className="ml-1 font-mono-crypto font-semibold text-indigo-700">
                  Linked to {studentId.dex_id}
                </span>
              )}
            </p>
            <form onSubmit={handleIntakeSubmit} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={intakeType}
                  onChange={(e) => setIntakeType(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option>Project Build Request</option>
                  <option>Builder Guild Application</option>
                  <option>Campus Partnership Inquiry</option>
                </select>
                <input
                  type="text"
                  required
                  value={intakeTitle}
                  onChange={(e) => setIntakeTitle(e.target.value)}
                  placeholder="Project / Campus / Organization name"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows="3"
                required
                value={intakeDetails}
                onChange={(e) => setIntakeDetails(e.target.value)}
                placeholder="Describe your scope, timeline, or builder stack..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Inquiry
                </button>
                {intakeSent && (
                  <span className="text-xs font-semibold text-emerald-700">
                    Inquiry submitted! Our team will reach out.
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
      {/* 5. FAQ Section */}
      <section id="faq" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Frequently Asked Questions</h2>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {[
              { q: 'Who can join DEXSPHERE?', a: 'Any undergraduate or postgraduate student, from any college and any stream worldwide.' },
              { q: 'Is DEX Duel 2027 really free?', a: 'Yes. DEX Duel registration costs ₹0.' },
              { q: 'I am a beginner. Is this for me?', a: 'Yes. Round 1 tests fundamentals and AI literacy, and the community is built for learning together.' },
              { q: 'Where do I register?', a: 'Claim your DEXSPHERE ID on this site first, then complete registration on Unstop via the official link.' },
              { q: 'Can my college club partner with DEXSPHERE?', a: 'Yes. Use the Project & Builder Guild Intake form above and mention your club.' },
            ].map((item) => (
              <details key={item.q} className="py-4 group">
                <summary className="cursor-pointer font-semibold text-slate-900 text-sm flex items-center justify-between">
                  {item.q}
                </summary>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
