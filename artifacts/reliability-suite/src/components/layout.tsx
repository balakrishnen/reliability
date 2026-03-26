import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Activity, FolderKanban, LayoutDashboard, LineChart, ShieldAlert, GitMerge, TrendingDown, Settings, Wrench, ChevronDown, GraduationCap } from "lucide-react";
import { SidebarProvider, SidebarTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const mainNav = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
];

const toolsNav = [
  { name: "Life Data Analysis", href: "/life-data", icon: LineChart },
  { name: "RBD", href: "/rbd", icon: GitMerge },
  { name: "FMEA", href: "/fmea", icon: ShieldAlert },
  { name: "FRACAS", href: "/fracas", icon: Activity },
  { name: "S-N Curve Analysis", href: "/sn-analysis", icon: TrendingDown },
];

const bottomNav = [
  { name: "Training", href: "/training", icon: GraduationCap },
  { name: "Settings", href: "/settings", icon: Settings },
];

function NavItem({ item, location }: { item: { name: string; href: string; icon: React.ElementType }; location: string }) {
  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
  return (
    <SidebarMenuItem key={item.name}>
      <SidebarMenuButton asChild isActive={isActive} className={cn(
        "transition-all duration-200 ease-in-out hover:bg-secondary/50",
        isActive ? "bg-primary/10 text-primary font-medium shadow-sm" : "text-muted-foreground"
      )}>
        <Link href={item.href} className="flex items-center gap-3 py-2.5 px-3 rounded-lg">
          <item.icon className={cn("w-4 h-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
          <span>{item.name}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function AppSidebar() {
  const [location] = useLocation();
  const anyToolActive = toolsNav.some(item => location === item.href || (item.href !== "/" && location.startsWith(item.href)));
  const [toolsOpen, setToolsOpen] = useState(anyToolActive);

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

        <SidebarGroup className="mt-2">
          <SidebarGroupContent>
            <SidebarMenu className="px-3">
              <SidebarMenuItem>
                <button
                  onClick={() => setToolsOpen(o => !o)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono uppercase tracking-widest transition-colors",
                    anyToolActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1 text-left">Tools</span>
                  <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", toolsOpen && "rotate-180")} />
                </button>
              </SidebarMenuItem>

              <div className={cn(
                "overflow-hidden transition-all duration-200 ease-in-out",
                toolsOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              )}>
                <div className="pl-2 border-l border-border/50 ml-4 mt-0.5 space-y-0.5">
                  {toolsNav.map(item => <NavItem key={item.href} item={item} location={location} />)}
                </div>
              </div>
            </SidebarMenu>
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
