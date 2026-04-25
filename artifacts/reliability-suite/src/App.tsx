import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import LandingPage from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Projects from "@/pages/projects";
import ProjectDetail from "@/pages/project-detail";
import ProjectReport from "@/pages/project-report";
import LifeData from "@/pages/life-data";
import LifeDataDetail from "@/pages/life-data-detail";
import RbdList from "@/pages/rbd";
import RbdDetail from "@/pages/rbd-detail";
import FmeaList from "@/pages/fmea";
import FmeaDetail from "@/pages/fmea-detail";
import FracasList from "@/pages/fracas";
import FracasDetail from "@/pages/fracas-detail";
import SnAnalysisList from "@/pages/sn-analysis";
import SnAnalysisDetail from "@/pages/sn-analysis-detail";
import FaultTreeAnalysis from "@/pages/fta";
import RiskMatrix from "@/pages/risk-matrix";
import AltPage from "@/pages/alt";
import StressStrength from "@/pages/stress-strength";
import HaltPage from "@/pages/halt";
import MeostPage from "@/pages/meost";
import Maintainability from "@/pages/maintainability";
import Settings from "@/pages/settings";
import Training from "@/pages/training";
import ReliabilityGrowth from "@/pages/reliability-growth";
import ReliabilityPrediction from "@/pages/reliability-prediction";
import ReliabilityDemo from "@/pages/reliability-demo";
import TestPlanner from "@/pages/test-planner";
import ProductionScreening from "@/pages/production-screening";
import ReliabilityAllocation from "@/pages/reliability-allocation";
import MonteCarlo from "@/pages/monte-carlo";
import Derating from "@/pages/derating";
import ToleranceAnalysis from "@/pages/tolerance-analysis";
import SampleSize from "@/pages/sample-size";
import BurnIn from "@/pages/burn-in";
import WarrantyMcf from "@/pages/warranty-mcf";
import Rcm from "@/pages/rcm";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/projects" component={Projects} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/projects/:id/report" component={ProjectReport} />
      <Route path="/life-data" component={LifeData} />
      <Route path="/life-data/:id" component={LifeDataDetail} />
      <Route path="/rbd" component={RbdList} />
      <Route path="/rbd/:id" component={RbdDetail} />
      <Route path="/fmea" component={FmeaList} />
      <Route path="/fmea/:id" component={FmeaDetail} />
      <Route path="/fracas" component={FracasList} />
      <Route path="/fracas/:id" component={FracasDetail} />
      <Route path="/sn-analysis" component={SnAnalysisList} />
      <Route path="/sn-analysis/:id" component={SnAnalysisDetail} />
      <Route path="/fta" component={FaultTreeAnalysis} />
      <Route path="/risk-matrix" component={RiskMatrix} />
      <Route path="/alt" component={AltPage} />
      <Route path="/stress-strength" component={StressStrength} />
      <Route path="/halt" component={HaltPage} />
      <Route path="/meost" component={MeostPage} />
      <Route path="/maintainability" component={Maintainability} />
      <Route path="/settings" component={Settings} />
      <Route path="/training" component={Training} />
      <Route path="/reliability-growth" component={ReliabilityGrowth} />
      <Route path="/reliability-prediction" component={ReliabilityPrediction} />
      <Route path="/reliability-demo" component={ReliabilityDemo} />
      <Route path="/test-planner" component={TestPlanner} />
      <Route path="/production-screening" component={ProductionScreening} />
      <Route path="/reliability-allocation" component={ReliabilityAllocation} />
      <Route path="/monte-carlo" component={MonteCarlo} />
      <Route path="/derating" component={Derating} />
      <Route path="/tolerance-analysis" component={ToleranceAnalysis} />
      <Route path="/sample-size" component={SampleSize} />
      <Route path="/burn-in" component={BurnIn} />
      <Route path="/warranty-mcf" component={WarrantyMcf} />
      <Route path="/rcm" component={Rcm} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
