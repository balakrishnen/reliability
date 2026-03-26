import { Link, useLocation } from "wouter";
import { Activity, FolderKanban, LayoutDashboard, LineChart, ShieldAlert, GitMerge, Map, TrendingDown } from "lucide-react";
import { SidebarProvider, SidebarTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Life Data Analysis", href: "/life-data", icon: LineChart },
  { name: "RBD", href: "/rbd", icon: GitMerge },
  { name: "FMEA", href: "/fmea", icon: ShieldAlert },
  { name: "FRACAS", href: "/fracas", icon: Activity },
  { name: "S-N Curve Analysis", href: "/sn-analysis", icon: TrendingDown },
  { name: "Settings", href: "/settings", icon: Map },
];

function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r border-border/50 bg-card">
      <SidebarContent>
        <div className="p-5 pb-4">
          <div className="flex items-center gap-3 font-mono font-bold text-xl text-primary tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            ReliaSuite
          </div>
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2 px-5">Modules</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-3">
              {navigation.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={isActive} className={cn(
                      "transition-all duration-200 ease-in-out hover:bg-secondary/50",
                      isActive ? "bg-primary/10 text-primary font-medium shadow-sm" : "text-muted-foreground"
                    )}>
                      <Link href={item.href} className="flex items-center gap-3 py-2.5 px-3 rounded-lg">
                        <item.icon className={cn("w-5 h-5 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                        <span>{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "18rem",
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
