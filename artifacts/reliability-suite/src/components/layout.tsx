import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Activity, FolderKanban, LayoutDashboard, LineChart, ShieldAlert,
  GitMerge, TrendingDown, Settings, ChevronDown, GraduationCap,
  GitFork, LayoutGrid, Thermometer, Sigma, Wrench, Zap, Layers,
  BarChart3, TrendingUp, FlaskConical, Shield,
  Target, Dices, Battery, Ruler, Calculator, Flame, Receipt, ListChecks,
} from "lucide-react";
import {
  SidebarProvider, SidebarTrigger, Sidebar, SidebarContent,
  SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const mainNav = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
];

const phases = [
  {
    label: "Product Planning",
    sublabel: "Model · Predict · Allocate",
    items: [
      { name: "RBD", href: "/rbd", icon: GitMerge },
      { name: "Reliability Allocation", href: "/reliability-allocation", icon: Target },
      { name: "Monte Carlo", href: "/monte-carlo", icon: Dices },
    ],
  },
  {
    label: "Design & Development",
    sublabel: "Identify · Analyse · Derate",
    items: [
      { name: "FMEA", href: "/fmea", icon: ShieldAlert },
      { name: "Fault Tree Analysis", href: "/fta", icon: GitFork },
      { name: "Stress-Strength", href: "/stress-strength", icon: Sigma },
      { name: "S-N Curve Analysis", href: "/sn-analysis", icon: TrendingDown },
      { name: "HALT", href: "/halt", icon: Zap },
      { name: "Reliability Prediction", href: "/reliability-prediction", icon: BarChart3 },
      { name: "Derating Analysis", href: "/derating", icon: Battery },
      { name: "Tolerance Analysis", href: "/tolerance-analysis", icon: Ruler },
    ],
  },
  {
    label: "Verification & Validation",
    sublabel: "Test · Accelerate · Demonstrate",
    items: [
      { name: "Test Planner", href: "/test-planner", icon: FlaskConical },
      { name: "MEOST", href: "/meost", icon: Layers },
      { name: "ALT", href: "/alt", icon: Thermometer },
      { name: "Risk Matrix", href: "/risk-matrix", icon: LayoutGrid },
      { name: "Reliability Growth", href: "/reliability-growth", icon: TrendingUp },
      { name: "Life Data Analysis", href: "/life-data", icon: LineChart },
      { name: "Reliability Demo", href: "/reliability-demo", icon: FlaskConical },
      { name: "Sample Size", href: "/sample-size", icon: Calculator },
    ],
  },
  {
    label: "Production Screening",
    sublabel: "HASS · ESS · Burn-in",
    items: [
      { name: "Screening Planner", href: "/production-screening", icon: Shield },
      { name: "Burn-in Optimizer", href: "/burn-in", icon: Flame },
    ],
  },
  {
    label: "Field & Deployment",
    sublabel: "Track · Report · Improve",
    items: [
      { name: "FRACAS", href: "/fracas", icon: Activity },
      { name: "Maintainability", href: "/maintainability", icon: Wrench },
      { name: "Warranty MCF", href: "/warranty-mcf", icon: Receipt },
      { name: "RCM", href: "/rcm", icon: ListChecks },
    ],
  },
];

const allToolHrefs = phases.flatMap(p => p.items.map(i => i.href));

const bottomNav = [
  { name: "Training", href: "/training", icon: GraduationCap },
  { name: "Settings", href: "/settings", icon: Settings },
];

function NavItem({ item, location }: { item: { name: string; href: string; icon: React.ElementType }; location: string }) {
  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} className={cn(
        "transition-all duration-200 ease-in-out hover:bg-secondary/50",
        isActive ? "bg-primary/10 text-primary font-medium shadow-sm" : "text-muted-foreground"
      )}>
        <Link href={item.href} className="flex items-center gap-3 py-2 px-3 rounded-lg">
          <item.icon className={cn("w-4 h-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
          <span className="text-sm">{item.name}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function PhaseSection({ phase, location }: { phase: typeof phases[0]; location: string }) {
  const isAnyActive = phase.items.some(i => location === i.href || (i.href !== "/" && location.startsWith(i.href)));
  const [open, setOpen] = useState(isAnyActive);

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-widest transition-colors",
          isAnyActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <span className="flex-1 text-left leading-tight">
          <span className="block font-bold">{phase.label}</span>
        </span>
        <ChevronDown className={cn("w-3 h-3 transition-transform duration-200 shrink-0", open && "rotate-180")} />
      </button>

      <div className={cn(
        "overflow-hidden transition-all duration-200 ease-in-out",
        open ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"
      )}>
        <div className="pl-2 border-l border-border/50 ml-4 mt-0.5 space-y-0.5">
          {phase.items.map(item => <NavItem key={item.href} item={item} location={location} />)}
        </div>
      </div>
    </div>
  );
}

function AppSidebar() {
  const [location] = useLocation();
  const anyToolActive = allToolHrefs.some(h => location === h || (h !== "/" && location.startsWith(h)));

  return (
    <Sidebar className="border-r border-border/50 bg-card">
      <SidebarContent className="flex flex-col h-full">
        <div className="p-5 pb-4 shrink-0">
          <div className="flex items-center gap-3 font-mono font-bold text-xl text-primary tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            ReliaSuite
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="px-3">
              {mainNav.map(item => <NavItem key={item.href} item={item} location={location} />)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-2 flex-1 overflow-y-auto">
          <SidebarGroupContent>
            <div className="px-3 py-1">
              <p className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/60 px-3 mb-2">Reliability Toolkit</p>
              {phases.map(phase => (
                <PhaseSection key={phase.label} phase={phase} location={location} />
              ))}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="px-3">
                {bottomNav.map(item => <NavItem key={item.href} item={item} location={location} />)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background font-sans overflow-hidden selection:bg-primary/30">
        <AppSidebar />
        <div className="flex flex-col flex-1 relative min-w-0">
          <header className="flex items-center justify-between px-4 py-3 md:px-6 md:py-4 border-b border-border/40 bg-card/50 backdrop-blur-sm z-10 shrink-0">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors h-9 w-9" />
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs font-mono text-muted-foreground bg-secondary/50 px-2.5 py-1 rounded-md border border-border/50">
                v1.0.0-beta
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 custom-scrollbar">
            <div className="max-w-7xl mx-auto w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
