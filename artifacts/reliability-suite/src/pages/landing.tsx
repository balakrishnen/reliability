import { Link } from "wouter";
import {
  ArrowRight, CheckCircle2, BarChart3, Shield, Zap, FlaskConical,
  GitBranch, Activity, Target, TrendingUp, Layers, Clock,
  ChevronRight, Star, Award, Users, BookOpen, Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Data ───────────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how" },
  { label: "Tools", href: "#tools" },
  { label: "Docs", href: "/training" },
];

const PHASES = [
  {
    id: "pp",
    phase: "01",
    label: "Product Planning",
    color: "blue",
    bg: "bg-blue-500/10 border-blue-500/20",
    accent: "text-blue-400",
    dot: "bg-blue-500",
    icon: Target,
    tagline: "Set targets before a single part is drawn.",
    tools: ["Reliability Requirements", "APQP Gate Reviews", "Risk Register", "Reliability Roadmap"],
    desc: "Define MTTF targets, field return budgets, and warranty goals. Align reliability requirements to customer specs from day one.",
  },
  {
    id: "dd",
    phase: "02",
    label: "Design & Development",
    color: "amber",
    bg: "bg-amber-500/10 border-amber-500/20",
    accent: "text-amber-400",
    dot: "bg-amber-500",
    icon: FlaskConical,
    tagline: "Build reliability in, not test it out.",
    tools: ["FMEA Worksheet", "Fault Tree Analysis", "Stress-Strength", "Parts Count Prediction", "S-N Fatigue Analysis", "RBD Modelling"],
    desc: "Run FMEA, model system reliability with RBD, predict parts-count failure rates, and analyse fatigue with S-N curves — all server-side, all traceable.",
  },
  {
    id: "vv",
    phase: "03",
    label: "Verification & Validation",
    color: "teal",
    bg: "bg-teal-500/10 border-teal-500/20",
    accent: "text-teal-400",
    dot: "bg-teal-500",
    icon: Shield,
    tagline: "Prove your design works before launch.",
    tools: ["Reliability Demo Tests", "HALT / MEOST Protocol", "Weibull Life Data", "Reliability Growth (Crow-AMSAA)", "ALT — Arrhenius / IPL"],
    desc: "Plan demonstration tests with the right sample size and confidence. Track reliability growth through development testing. Fit Weibull distributions to field data.",
  },
  {
    id: "fd",
    phase: "04",
    label: "Field & Deployment",
    color: "emerald",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    accent: "text-emerald-400",
    dot: "bg-emerald-500",
    icon: Activity,
    tagline: "Close the loop from field to design.",
    tools: ["FRACAS Issue Tracking", "Warranty Return Analysis", "Failure Rate Monitoring", "Corrective Action Closure"],
    desc: "Capture field failures, track corrective actions, and feed real-world data back into the next design cycle. Complete the DfR loop.",
  },
];

const TOOLS = [
  { name: "Weibull Analysis", tag: "Life Data", color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20" },
  { name: "FMEA Worksheet", tag: "Risk", color: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  { name: "Reliability Block Diagram", tag: "System", color: "bg-blue-500/15 text-blue-400 border-blue-500/20" },
  { name: "Fault Tree Analysis", tag: "Risk", color: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  { name: "S-N Fatigue Analysis", tag: "Fatigue", color: "bg-orange-500/15 text-orange-400 border-orange-500/20" },
  { name: "HALT / MEOST Planning", tag: "Testing", color: "bg-teal-500/15 text-teal-400 border-teal-500/20" },
  { name: "Crow-AMSAA Growth", tag: "Growth", color: "bg-teal-500/15 text-teal-400 border-teal-500/20" },
  { name: "Parts Count Prediction", tag: "Prediction", color: "bg-blue-500/15 text-blue-400 border-blue-500/20" },
  { name: "Reliability Demo Test", tag: "Testing", color: "bg-teal-500/15 text-teal-400 border-teal-500/20" },
  { name: "Stress-Strength Analysis", tag: "Margins", color: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  { name: "Accelerated Life Testing", tag: "ALT", color: "bg-orange-500/15 text-orange-400 border-orange-500/20" },
  { name: "FRACAS Tracking", tag: "Field", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  { name: "Maintainability Analysis", tag: "MTTR", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  { name: "Risk Matrix", tag: "Risk", color: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  { name: "DfR Roadmap", tag: "Planning", color: "bg-blue-500/15 text-blue-400 border-blue-500/20" },
];

const STEPS = [
  {
    num: "01",
    title: "Create a Project",
    desc: "Set your product name, reliability targets, and select the relevant DfR phases. The roadmap auto-generates from your inputs.",
    icon: BookOpen,
  },
  {
    num: "02",
    title: "Run Your Analyses",
    desc: "Enter data into any tool — Weibull, FMEA, RBD, S-N. All calculations execute on the server with validated engineering models.",
    icon: BarChart3,
  },
  {
    num: "03",
    title: "Close the DfR Loop",
    desc: "Results feed directly into the next phase. Field FRACAS data informs the next FMEA. Design changes reflect in life predictions instantly.",
    icon: GitBranch,
  },
];

const TESTIMONIALS = [
  {
    quote: "ReliaSuite replaced four separate Excel workbooks we were maintaining for FMEA, Weibull, RBD and FRACAS. The server-side calculations give us audit-ready results every time.",
    name: "Sarah K.",
    role: "Principal Reliability Engineer",
    company: "Home Appliances OEM",
    stars: 5,
  },
  {
    quote: "The Crow-AMSAA tracking during development testing alone was worth it. We identified the reliability growth plateau 6 weeks earlier than with our old process.",
    name: "David M.",
    role: "DfR Lead",
    company: "Automotive Tier 1",
    stars: 5,
  },
  {
    quote: "Finally a tool that covers the full product lifecycle — from requirements through field feedback — without forcing us into a per-seat enterprise contract.",
    name: "Priya L.",
    role: "VP Engineering",
    company: "Industrial Equipment",
    stars: 5,
  },
];

const STATS = [
  { value: "18+", label: "Engineering Tools" },
  { value: "4", label: "DfR Lifecycle Phases" },
  { value: "100%", label: "Server-Side Calcs" },
  { value: "ASQ CRE", label: "Aligned BoK" },
];

// ─── Components ──────────────────────────────────────────────────────────────

function PhaseTag({ label, color }: { label: string; color: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border ${color}`}>
      {label}
    </span>
  );
}

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#09090b]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">ReliaSuite</span>
          <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded border border-blue-500/30 uppercase tracking-wider">beta</span>
        </div>

        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} className="text-sm text-zinc-400 hover:text-white transition-colors">
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-white text-sm">
              Sign in
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 font-medium">
              Get Started Free
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center pt-16 overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#09090b] via-[#0d1117] to-[#09090b]" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/4 w-[300px] h-[300px] bg-teal-500/8 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-[300px] h-[300px] bg-amber-500/6 rounded-full blur-[100px] pointer-events-none" />

      {/* Grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/8 text-blue-400 text-xs font-mono uppercase tracking-wider mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          Design for Reliability — Full Lifecycle Coverage
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white leading-[1.05] mb-6">
          Reliability Engineering
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">
            built for builders.
          </span>
        </h1>

        <p className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          The complete DfR platform for appliance, automotive, and industrial teams — covering every phase from reliability requirements through field FRACAS, powered by validated engineering models.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link href="/dashboard">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/20 font-semibold px-8 h-12 text-base group">
              Launch ReliaSuite Free
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <a href="#how">
            <Button size="lg" variant="outline" className="border-white/10 text-white hover:bg-white/5 h-12 px-8 text-base group">
              <Play className="w-4 h-4 mr-2 text-zinc-400" />
              See how it works
            </Button>
          </a>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/5 rounded-2xl overflow-hidden border border-white/5 shadow-2xl">
          {STATS.map(s => (
            <div key={s.label} className="bg-[#0d1117] px-6 py-5 text-center">
              <div className="text-3xl font-bold text-white font-mono mb-1">{s.value}</div>
              <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* App preview mockup */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 mt-16">
        <div className="rounded-2xl border border-white/10 bg-[#0d1117] shadow-2xl overflow-hidden">
          {/* Fake browser chrome */}
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-[#09090b]">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
            </div>
            <div className="flex-1 mx-4 h-6 rounded bg-white/5 flex items-center px-3">
              <span className="text-xs text-zinc-600 font-mono">reliasuite.app/dashboard</span>
            </div>
          </div>

          {/* App layout preview */}
          <div className="flex h-64 md:h-80">
            {/* Sidebar */}
            <div className="w-52 bg-[#09090b] border-r border-white/5 p-3 hidden md:block shrink-0">
              <div className="flex items-center gap-2 mb-4 px-2">
                <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center">
                  <Activity className="w-3 h-3 text-white" />
                </div>
                <span className="text-xs font-bold text-white">ReliaSuite</span>
              </div>
              {[
                { label: "Dashboard", active: false },
                { label: "RELIABILITY TOOLKIT", section: true },
                { label: "Product Planning", indent: false },
                { label: "FMEA", indent: true, active: true },
                { label: "Fault Tree Analysis", indent: true },
                { label: "Stress-Strength", indent: true },
                { label: "S-N Curve Analysis", indent: true },
                { label: "Verification & Validation", section: false },
                { label: "Life Data (Weibull)", indent: true },
              ].map((item, i) => (
                <div
                  key={i}
                  className={`px-2 py-1 rounded text-[10px] font-mono ${
                    item.section ? "text-zinc-600 uppercase tracking-widest mt-3 mb-1" :
                    item.active ? "bg-blue-500/15 text-blue-400" :
                    item.indent ? "text-zinc-500 pl-4" :
                    "text-zinc-400"
                  }`}
                >
                  {item.label}
                </div>
              ))}
            </div>

            {/* Main content preview */}
            <div className="flex-1 p-4 space-y-3 overflow-hidden">
              <div className="text-sm font-bold text-white">Washing Machine DFMEA</div>
              {/* KPI cards */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "Total Modes", value: "6", color: "" },
                  { label: "Critical RPN ≥200", value: "1", color: "text-red-400" },
                  { label: "High RPN ≥100", value: "2", color: "text-orange-400" },
                  { label: "Avg RPN", value: "112", color: "" },
                ].map(k => (
                  <div key={k.label} className="bg-white/3 rounded-lg p-2 border border-white/5">
                    <div className="text-[8px] text-zinc-500 uppercase font-mono">{k.label}</div>
                    <div className={`text-lg font-bold font-mono ${k.color || "text-white"}`}>{k.value}</div>
                  </div>
                ))}
              </div>

              {/* Table preview */}
              <div className="bg-white/3 rounded-lg border border-white/5 overflow-hidden">
                <div className="grid grid-cols-5 gap-0 text-[8px] font-mono text-zinc-600 uppercase bg-white/3 px-3 py-1.5 border-b border-white/5">
                  <span>Component</span><span>Failure Mode</span><span className="text-center">S</span><span className="text-center">RPN</span><span>Actions</span>
                </div>
                {[
                  { comp: "Drum Motor", mode: "Winding short circuit", s: "9", rpn: "108", rpnColor: "text-orange-400", actions: "Improve shaft seal IP rating" },
                  { comp: "Water Pump", mode: "Impeller blockage", s: "8", rpn: "240", rpnColor: "text-red-400", actions: "Add microfilter upstream" },
                  { comp: "Drum Bearings", mode: "Premature wear/spalling", s: "7", rpn: "105", rpnColor: "text-orange-400", actions: "Upgrade to C3 bearing grade" },
                ].map((row, i) => (
                  <div key={i} className="grid grid-cols-5 gap-0 text-[9px] font-mono px-3 py-1.5 border-b border-white/3 text-zinc-400 items-center">
                    <span className="text-zinc-300">{row.comp}</span>
                    <span className="text-red-400/80 truncate pr-2">{row.mode}</span>
                    <span className="text-center text-white font-bold">{row.s}</span>
                    <span className={`text-center font-bold ${row.rpnColor}`}>{row.rpn}</span>
                    <span className="truncate text-zinc-500">{row.actions}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#09090b] to-transparent pointer-events-none" />
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-[#09090b] relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="text-xs font-mono uppercase tracking-widest text-blue-400 mb-4">Four Phases. One Platform.</div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">The complete DfR lifecycle</h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            Most reliability tools cover one phase. ReliaSuite covers all four — with data flowing seamlessly between them.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {PHASES.map(phase => {
            const Icon = phase.icon;
            return (
              <div key={phase.id} className={`rounded-2xl border p-8 ${phase.bg} relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200`}>
                {/* Phase number watermark */}
                <div className={`absolute top-4 right-6 text-8xl font-bold font-mono opacity-5 ${phase.accent}`}>{phase.phase}</div>

                <div className="flex items-start gap-4 mb-6">
                  <div className={`w-10 h-10 rounded-xl ${phase.bg} border flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${phase.accent}`} />
                  </div>
                  <div>
                    <div className={`text-xs font-mono uppercase tracking-wider ${phase.accent} mb-1`}>Phase {phase.phase}</div>
                    <h3 className="text-xl font-bold text-white">{phase.label}</h3>
                    <p className={`text-sm font-mono ${phase.accent} mt-0.5`}>{phase.tagline}</p>
                  </div>
                </div>

                <p className="text-zinc-400 text-sm leading-relaxed mb-6">{phase.desc}</p>

                <div className="flex flex-wrap gap-2">
                  {phase.tools.map(t => (
                    <span key={t} className={`text-xs px-2.5 py-1 rounded-full border ${phase.bg} ${phase.accent} font-mono`}>{t}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section id="how" className="py-24 bg-[#0d1117] relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:64px_64px]" />
      <div className="relative max-w-5xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="text-xs font-mono uppercase tracking-widest text-teal-400 mb-4">How It Works</div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">From targets to field data in three steps</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connecting line */}
          <div className="hidden md:block absolute top-8 left-1/6 right-1/6 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="text-center relative">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6 relative">
                  <Icon className="w-7 h-7 text-blue-400" />
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold font-mono">{i + 1}</div>
                </div>
                <div className="text-xs font-mono text-blue-400 uppercase tracking-wider mb-2">{step.num}</div>
                <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ToolsSection() {
  return (
    <section id="tools" className="py-24 bg-[#09090b]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="text-xs font-mono uppercase tracking-widest text-amber-400 mb-4">Engineering Tools</div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Everything your team needs</h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            18+ validated engineering tools. No more separate Excel workbooks, Python scripts, or commercial software licences.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 justify-center mb-12">
          {TOOLS.map(tool => (
            <div
              key={tool.name}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium ${tool.color} hover:scale-105 transition-transform cursor-default`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {tool.name}
              <span className="text-[10px] opacity-60 font-mono">{tool.tag}</span>
            </div>
          ))}
        </div>

        {/* Key differentiators */}
        <div className="grid md:grid-cols-3 gap-6 mt-12">
          {[
            {
              icon: Zap,
              title: "Server-Side Calculations",
              desc: "All engineering models run on a validated Python/NumPy backend — MLE fitting, Weibull, AMSAA. Not spreadsheet guesswork.",
              color: "text-yellow-400",
              bg: "bg-yellow-500/8 border-yellow-500/15",
            },
            {
              icon: Layers,
              title: "Cross-Phase Data Flow",
              desc: "Field FRACAS failures automatically inform the next FMEA iteration. Life data feeds RBD blocks. The loop is closed by design.",
              color: "text-blue-400",
              bg: "bg-blue-500/8 border-blue-500/15",
            },
            {
              icon: Award,
              title: "ASQ CRE Aligned",
              desc: "Methodology and terminology aligned to the ASQ Certified Reliability Engineer Body of Knowledge — audit-ready by default.",
              color: "text-emerald-400",
              bg: "bg-emerald-500/8 border-emerald-500/15",
            },
          ].map(d => {
            const Icon = d.icon;
            return (
              <div key={d.title} className={`rounded-2xl border p-6 ${d.bg}`}>
                <Icon className={`w-8 h-8 ${d.color} mb-4`} />
                <h3 className="font-bold text-white mb-2">{d.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{d.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="py-24 bg-[#0d1117]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-4">Testimonials</div>
          <h2 className="text-4xl font-bold text-white mb-4">Trusted by reliability engineers</h2>
          <p className="text-zinc-400">From home appliances to aerospace — teams across industries rely on ReliaSuite.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="bg-white/3 border border-white/6 rounded-2xl p-6 hover:border-white/10 transition-colors">
              <div className="flex gap-0.5 mb-4">
                {Array.from({ length: t.stars }).map((_, si) => (
                  <Star key={si} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed mb-6">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500/30 to-teal-500/30 border border-white/10 flex items-center justify-center text-xs font-bold text-white">
                  {t.name[0]}
                </div>
                <div>
                  <div className="text-sm font-medium text-white">{t.name}</div>
                  <div className="text-xs text-zinc-500">{t.role} · {t.company}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function UseCasesSection() {
  const cases = [
    { industry: "Home Appliances", example: "Washing machine drum motor Weibull analysis feeding warranty reserve model", icon: "🫧" },
    { industry: "Automotive", example: "FMEA → FTA → RBD reliability chain for EV drivetrain components", icon: "🚗" },
    { industry: "Industrial Equipment", example: "HALT protocol planning + FRACAS corrective action loop for compressors", icon: "⚙️" },
    { industry: "Aerospace", example: "Crow-AMSAA reliability growth tracking through development and qualification", icon: "✈️" },
    { industry: "Medical Devices", example: "Risk-based FMEA aligned to ISO 14971 with full RPN audit trail", icon: "🏥" },
    { industry: "Consumer Electronics", example: "Parts-count prediction (MIL-HDBK-217) for PCB and connector life estimation", icon: "📱" },
  ];

  return (
    <section className="py-24 bg-[#09090b]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="text-xs font-mono uppercase tracking-widest text-blue-400 mb-4">Use Cases</div>
          <h2 className="text-4xl font-bold text-white mb-4">Built for any product team</h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cases.map(c => (
            <div key={c.industry} className="bg-white/3 border border-white/6 rounded-xl p-5 hover:border-white/10 hover:bg-white/4 transition-all group">
              <div className="text-2xl mb-3">{c.icon}</div>
              <div className="text-sm font-bold text-white mb-1">{c.industry}</div>
              <div className="text-xs text-zinc-500 leading-relaxed">{c.example}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="py-32 relative overflow-hidden bg-[#0d1117]">
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/15 rounded-full blur-[100px]" />
      </div>
      <div className="relative max-w-3xl mx-auto px-6 text-center">
        <div className="text-xs font-mono uppercase tracking-widest text-blue-400 mb-6">Get Started Today</div>
        <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
          Build products that
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">last longer.</span>
        </h2>
        <p className="text-xl text-zinc-400 mb-10 leading-relaxed">
          ReliaSuite is free to use. No credit card. No per-seat licences. No per-calculation paywalls. Just reliable engineering.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link href="/dashboard">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/20 font-semibold px-10 h-14 text-lg group">
              Launch ReliaSuite
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <Link href="/training">
            <Button size="lg" variant="outline" className="border-white/10 text-white hover:bg-white/5 h-14 px-10 text-lg">
              View Training Roadmap
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-zinc-500">
          {[
            "Free to use",
            "All 18+ tools included",
            "Server-side calculations",
            "No installation",
          ].map(f => (
            <span key={f} className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {f}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#09090b] py-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white">ReliaSuite</span>
            </div>
            <p className="text-zinc-500 text-sm leading-relaxed max-w-sm">
              The professional reliability engineering platform for product teams who take DfR seriously. Four phases, 18+ tools, one workflow.
            </p>
          </div>

          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-600 mb-4">Product</div>
            <div className="space-y-2">
              {["Dashboard", "Projects", "FMEA", "Life Data Analysis", "RBD Modelling", "FRACAS Tracking"].map(l => (
                <div key={l}>
                  <Link href="/dashboard" className="text-sm text-zinc-500 hover:text-white transition-colors">{l}</Link>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-600 mb-4">Resources</div>
            <div className="space-y-2">
              {[
                { label: "Training Roadmap", href: "/training" },
                { label: "DfR Methodology", href: "/training" },
                { label: "ASQ CRE BoK", href: "/training" },
                { label: "Settings", href: "/settings" },
              ].map(l => (
                <div key={l.label}>
                  <Link href={l.href} className="text-sm text-zinc-500 hover:text-white transition-colors">{l.label}</Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-600 font-mono">© 2026 ReliaSuite. Built for reliability engineers.</p>
          <div className="flex items-center gap-2 text-xs text-zinc-600 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            All systems operational
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <ToolsSection />
      <TestimonialsSection />
      <UseCasesSection />
      <CtaSection />
      <Footer />
    </div>
  );
}
