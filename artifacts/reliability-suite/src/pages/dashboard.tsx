import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Activity, AlertCircle, FolderKanban, ShieldAlert } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Reliability Dashboard</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm">System Overview & Key Metrics</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="h-32 bg-secondary/20 animate-pulse border-border/50" />
            ))}
          </div>
        ) : isError || !summary ? (
          <div className="p-6 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 font-mono text-sm">
            Failed to load dashboard metrics. Check API connection.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard 
                title="Active Projects" 
                value={summary.activeProjects.toString()} 
                subtitle={`Out of ${summary.totalProjects} total`}
                icon={FolderKanban}
                color="text-blue-400"
                bg="bg-blue-400/10"
              />
              <MetricCard 
                title="Open FRACAS" 
                value={summary.openFracasReports.toString()} 
                subtitle={`${summary.criticalFracasReports} critical issues`}
                icon={Activity}
                color={summary.openFracasReports > 0 ? "text-orange-400" : "text-emerald-400"}
                bg={summary.openFracasReports > 0 ? "bg-orange-400/10" : "bg-emerald-400/10"}
              />
              <MetricCard 
                title="High RPN Modes" 
                value={summary.highRpnFailureModes.toString()} 
                subtitle="Across all FMEA studies"
                icon={ShieldAlert}
                color={summary.highRpnFailureModes > 0 ? "text-red-400" : "text-emerald-400"}
                bg={summary.highRpnFailureModes > 0 ? "bg-red-400/10" : "bg-emerald-400/10"}
              />
              <MetricCard 
                title="Total Analyses" 
                value={(summary.totalAnalyses + summary.totalRbdDiagrams).toString()} 
                subtitle="Life Data & RBDs"
                icon={AlertCircle}
                color="text-blue-500"
                bg="bg-blue-500/10 border-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="p-6 border-border/50 shadow-lg shadow-black/20">
                <h3 className="text-lg font-semibold mb-6">Recent Activity</h3>
                <div className="space-y-6">
                  {summary.recentActivity?.length > 0 ? summary.recentActivity.map((activity, i) => (
                    <div key={i} className="flex gap-4 items-start relative before:absolute before:left-[11px] before:top-8 before:bottom-[-24px] before:w-[2px] before:bg-border/50 last:before:hidden">
                      <div className="w-6 h-6 rounded-full bg-secondary border-2 border-card z-10 flex items-center justify-center" />
                      <div className="flex-1 pb-2">
                        <p className="text-sm">
                          <span className="font-semibold text-foreground capitalize">{activity.action}</span>{' '}
                          <span className="text-muted-foreground uppercase text-xs tracking-wider font-mono px-1.5 py-0.5 rounded bg-secondary/50 mx-1">{activity.type.replace('_', ' ')}</span>{' '}
                          <span className="text-foreground">{activity.name}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">
                          {format(new Date(activity.timestamp), "MMM d, yyyy HH:mm")}
                        </p>
                      </div>
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground font-mono">No recent activity.</p>
                  )}
                </div>
              </Card>

              <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border/30 h-full min-h-[300px] flex items-center justify-center bg-secondary/20">
                {/* Abstract graphic replacing image requirement for empty state styling */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent mix-blend-overlay" />
                <div className="text-center z-10 p-8">
                  <Activity className="w-12 h-12 text-primary/40 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-foreground">System Health Normal</h3>
                  <p className="text-muted-foreground mt-2 max-w-sm text-sm font-mono">
                    All reliability modules are operating nominally. Begin a new analysis to populate advanced metrics.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, color, bg }: any) {
  return (
    <Card className="p-6 flex flex-col justify-between border-border/50 bg-card shadow-lg shadow-black/10 hover:-translate-y-1 transition-transform duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground font-mono uppercase tracking-wider">{title}</h3>
        <div className={`p-2 rounded-lg ${bg}`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold tracking-tight text-foreground">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      </div>
    </Card>
  );
}
