import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen, Download, ExternalLink, FileText, Presentation,
  LineChart, GitMerge, ShieldAlert, Activity, TrendingDown,
  CheckCircle2, Clock, ChevronRight, GraduationCap, Star, ChevronDown,
  Award, FlaskConical, BarChart3, Layers, Wrench, LayoutGrid, LayoutList,
  Map, GitFork, Sigma, Thermometer, Target, Search, Lightbulb, ArrowRight,
  PenLine,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CREQuiz } from "@/components/cre-quiz";

const STORAGE_KEY = "reliasuite_training_progress";

interface Lesson {
  id: string;
  title: string;
  duration: string;
  summary: string;
  keyPoints: string[];
  takeaway: string;
}

interface Module {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  level: "Beginner" | "Intermediate" | "Advanced" | "CRE Part I" | "CRE Part II" | "CRE Part III" | "CRE Part IV" | "CRE Part V";
  duration: string;
  lessons: Lesson[];
  toolHref: string;
  resources: { label: string; resourceId: string; type: "pdf" | "pptx" }[];
  description: string;
}

const MODULES: Module[] = [
  {
    id: "dfr",
    title: "Design for Reliability Basics",
    subtitle: "Foundation course",
    icon: GraduationCap,
    color: "text-primary bg-primary/10",
    level: "Beginner",
    duration: "3 h 20 min",
    description: "Understand the core principles of reliability engineering — from failure physics to reliability growth, system design, and the reliability lifecycle used in aerospace, automotive, and industrial applications.",
    toolHref: "/",
    resources: [{ label: "Course Slides (PPTX)", resourceId: "dfr-basics", type: "pptx" }],
    lessons: [
      {
        id: "dfr-1", title: "What is Reliability?", duration: "12 min",
        summary: "Reliability is the probability that an item performs its required function under stated conditions for a specified period of time. It is the cornerstone of every quality engineering programme.",
        keyPoints: [
          "Reliability R(t) = P(T > t): the probability that time-to-failure T exceeds mission time t.",
          "Closely related metrics: MTTF (Mean Time To Failure), MTBF (repairable systems), availability A = MTBF / (MTBF + MTTR).",
          "Reliability is determined at design time — you cannot test reliability into a product.",
          "Key standards: MIL-HDBK-217, IEC 60300, ISO 26262 (automotive), IEC 61508 (functional safety).",
          "Reliability engineering differs from quality control: quality is conformance to specs today; reliability is conformance over time.",
        ],
        takeaway: "Reliability must be designed in from day one. Define mission profiles, success criteria, and target R(t) before any hardware is built.",
      },
      {
        id: "dfr-2", title: "Failure Modes & Mechanisms", duration: "18 min",
        summary: "Understanding how and why parts fail is the foundation of all reliability analysis. Failure mechanisms are the physical, chemical, or mechanical processes that lead to degradation.",
        keyPoints: [
          "Failure mode: the observable way in which a part stops performing (e.g., open circuit, fracture, seizure).",
          "Failure mechanism: the physical root cause (fatigue, corrosion, electromigration, creep, wear).",
          "Bathtub curve: infant mortality (decreasing λ) → useful life (constant λ) → wear-out (increasing λ).",
          "Overstress failures occur when stress exceeds strength in a single event (brittle fracture, EOS).",
          "Wearout failures accumulate damage over time (fatigue crack growth, oxidation, dielectric breakdown).",
          "Use Physics-of-Failure (PoF) models (Coffin-Manson for thermal fatigue, Miner's rule for fatigue) to predict life.",
        ],
        takeaway: "Map each failure mechanism to a corresponding analysis tool: fatigue → S-N/Miner, corrosion → Arrhenius ALT, wear → tribology models.",
      },
      {
        id: "dfr-3", title: "Reliability Lifecycle & FRACAS", duration: "22 min",
        summary: "Reliability must be actively managed through every phase of the product lifecycle, from concept through disposal. FRACAS is the feedback loop that captures field experience.",
        keyPoints: [
          "Phases: Concept → Design → Development → Production → Operation → Disposal.",
          "Reliability programme plan (RPP) defines which analyses are required at each gate.",
          "Design reviews (PDR, CDR) must include reliability metrics as exit criteria.",
          "FRACAS (Failure Reporting, Analysis and Corrective Action System) closes the loop between field failures and design changes.",
          "Corrective action effectiveness is measured by whether failure rate drops after the fix is implemented.",
          "Reliability growth testing (RGT) intentionally stresses the design to find and fix failures before production.",
        ],
        takeaway: "A closed-loop FRACAS is the single most effective reliability growth tool. Every field failure is free test data — capture it systematically.",
      },
      {
        id: "dfr-4", title: "Reliability Block Diagrams Overview", duration: "20 min",
        summary: "An RBD is a graphical model showing how component reliabilities combine to determine system reliability. It supports both series and parallel (redundant) architectures.",
        keyPoints: [
          "Series system: R_sys = R₁ × R₂ × … × Rₙ. All blocks must work for the system to work.",
          "Parallel (active redundancy): R_sys = 1 – (1–R₁)(1–R₂). System fails only when ALL blocks fail.",
          "k-of-n redundancy: system works if at least k of n components are operational.",
          "Importance measures (Birnbaum, Criticality) identify which components most affect system reliability.",
          "RBDs assume statistically independent, binary (working/failed) components.",
          "Use ReliaSuite RBD module to draw diagrams and compute R(t) and MTTF automatically.",
        ],
        takeaway: "Draw the RBD early in design. It immediately shows where adding redundancy gives the biggest reliability return.",
      },
      {
        id: "dfr-5", title: "FMEA Fundamentals", duration: "25 min",
        summary: "FMEA (Failure Mode and Effects Analysis) is a structured, bottom-up technique for identifying potential failure modes, their causes, and their effects on the system.",
        keyPoints: [
          "Each failure mode is rated on three dimensions: Severity (S), Occurrence (O), Detection (D) — all on a 1–10 scale.",
          "Risk Priority Number: RPN = S × O × D. Higher RPN = higher risk.",
          "Modern AIAG-VDA FMEA (2019) adds Action Priority (AP): High / Medium / Low, which better handles high-severity items.",
          "DFMEA focuses on design-related failure modes; PFMEA focuses on manufacturing process failures.",
          "Corrective actions should target the highest Severity first, then highest Occurrence.",
          "FMEA is a living document — it must be updated when design or process changes occur.",
        ],
        takeaway: "Never leave an FMEA entry with S=9 or S=10 without a detection or prevention control, regardless of RPN.",
      },
      {
        id: "dfr-6", title: "Life Data & Distribution Fitting", duration: "28 min",
        summary: "Life data analysis uses statistical distributions to model time-to-failure data, enabling prediction of reliability metrics from a sample of test or field failures.",
        keyPoints: [
          "Common distributions: Weibull (most versatile), Lognormal (fatigue/corrosion), Exponential (constant failure rate electronics).",
          "Weibull parameters: β (shape) tells the failure pattern — β<1 infant mortality, β=1 random, β>1 wear-out.",
          "Parameter estimation methods: Maximum Likelihood Estimation (MLE, preferred) and Rank Regression.",
          "Censored data: suspensions (unfailed units) are valuable — do not discard them.",
          "Outputs: R(t) reliability function, F(t) CDF, h(t) hazard rate, MTTF, BX% life.",
          "Use ReliaSuite Life Data module to input failure/suspension data and compute all outputs.",
        ],
        takeaway: "Always check if your data is censored before fitting. Ignoring suspensions overstates the failure rate and gives pessimistic reliability estimates.",
      },
      {
        id: "dfr-7", title: "Accelerated Life Testing (ALT)", duration: "22 min",
        summary: "ALT applies elevated stress levels (temperature, voltage, vibration) to compress the life of a product so that failures occur in days or weeks rather than years.",
        keyPoints: [
          "Acceleration models: Arrhenius (temperature), Inverse Power Law (voltage/stress), Coffin-Manson (temperature cycling).",
          "Acceleration Factor (AF) relates stressed life to use-life: AF = L_use / L_stress.",
          "Arrhenius AF = exp[Ea/k × (1/T_use – 1/T_stress)]. Activation energy Ea ≈ 0.7–1.1 eV for most semiconductors.",
          "ALT should be designed to precipitate the same failure mechanism that occurs in the field — do not over-stress.",
          "HALT (Highly Accelerated Life Testing) finds design margins; HASS (burn-in) screens production defects.",
          "Always validate that ALT results extrapolate correctly back to use conditions.",
        ],
        takeaway: "Design ALT to reproduce the target failure mechanism. If you change the mechanism, the acceleration model is invalid.",
      },
      {
        id: "dfr-8", title: "Reliability Growth (Crow-AMSAA)", duration: "20 min",
        summary: "Reliability growth tracks improvement in system failure rate over time as failures are found and fixed during developmental testing.",
        keyPoints: [
          "Crow-AMSAA model: cumulative failures follow a power law Λ(t) = λtᵝ, where β<1 indicates growth.",
          "Plot cumulative failures vs. cumulative test time on log-log scale — a straight line confirms the model.",
          "Growth rate α = 1–β is the key metric; α=0.5 is a typical planning value.",
          "Planning uses a reliability growth curve to set test duration and expected MTBF at programme end.",
          "Fix-effectiveness factors (FEF) account for the fact that not every corrective action fully eliminates a failure mode.",
          "MIL-HDBK-189C provides detailed guidance on reliability growth planning and tracking.",
        ],
        takeaway: "Start reliability growth testing early and plan for failures. Every fix is an investment that pays off in field reliability.",
      },
      {
        id: "dfr-9", title: "System Safety & MIL-STD-882E", duration: "18 min",
        summary: "System safety analysis identifies hazards and ensures that risks are reduced to acceptable levels. It is closely related to reliability but focuses on safety-critical consequences.",
        keyPoints: [
          "MIL-STD-882E defines hazard severity categories: Catastrophic, Critical, Marginal, Negligible.",
          "Risk = Severity × Probability. Risk acceptance matrix determines required mitigation level.",
          "Fault Tree Analysis (FTA) is a top-down, deductive method that traces from a hazardous top event to basic causes.",
          "Event Tree Analysis (ETA) shows the sequence of events following an initiating event.",
          "Common Cause Failures (CCF) bypass redundancy — always analyse CCF in safety systems.",
          "Functional safety standards (IEC 61508, ISO 26262) define Safety Integrity Levels (SIL/ASIL) with quantitative PFD requirements.",
        ],
        takeaway: "For safety-critical systems, quantitative probability targets (e.g., Catastrophic < 1×10⁻⁹/hr) must be verified analytically and by test.",
      },
    ],
  },
  {
    id: "lda",
    title: "Life Data Analysis",
    subtitle: "Weibull & distribution fitting",
    icon: LineChart,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
    level: "Intermediate",
    duration: "2 h 10 min",
    description: "Master Weibull, Lognormal, and Exponential distribution fitting using Maximum Likelihood Estimation (MLE) and rank regression. Learn to compute MTTF, R(t), h(t), and build probability plots.",
    toolHref: "/life-data",
    resources: [{ label: "Weibull++ Quick Reference", resourceId: "qt-weibull", type: "pdf" }],
    lessons: [
      {
        id: "lda-1", title: "Probability Distributions in Reliability", duration: "15 min",
        summary: "Different failure mechanisms follow different statistical distributions. Selecting the correct distribution is the most important step in life data analysis.",
        keyPoints: [
          "Exponential: memoryless (constant λ). Appropriate for electronics in useful-life phase. CDF: F(t) = 1 – e^(–λt).",
          "Weibull 2-parameter: β (shape) and η (characteristic life). Most flexible — can model all three bathtub phases.",
          "Lognormal: appropriate for fatigue, corrosion, crack growth. ln(T) is normally distributed.",
          "Normal distribution: used for wear-out failures with a well-defined mean wear-out life.",
          "Distribution selection: use probability plots, goodness-of-fit (KS test, LKV), and engineering knowledge.",
          "Mixed distributions handle datasets with multiple distinct failure populations (bimodal probability plots).",
        ],
        takeaway: "Use engineering judgement first — then let the data confirm. Weibull is almost always a good starting point.",
      },
      {
        id: "lda-2", title: "Weibull Distribution Deep Dive", duration: "22 min",
        summary: "The Weibull distribution is the workhorse of reliability analysis. Understanding β and η is essential for interpreting any Weibull probability plot.",
        keyPoints: [
          "PDF: f(t) = (β/η)(t/η)^(β–1) exp[–(t/η)^β]. CDF: F(t) = 1 – exp[–(t/η)^β].",
          "β < 1: decreasing hazard rate (infant mortality, burn-in failures, defects).",
          "β = 1: constant hazard rate (random failures, exponential special case).",
          "β > 1: increasing hazard rate (wear-out, fatigue, ageing). β ≈ 2 is linear wear-out (Rayleigh).",
          "η (eta, characteristic life) = time at which 63.2% of units have failed, regardless of β.",
          "Three-parameter Weibull adds γ (location parameter / failure-free life): useful when no failures occur before time γ.",
          "B10 life (L10): time at which 10% of units have failed — a key metric for bearing and automotive component life.",
        ],
        takeaway: "Always report both β and η together with confidence bounds. A Weibull result without bounds is incomplete.",
      },
      {
        id: "lda-3", title: "MLE vs Rank Regression", duration: "18 min",
        summary: "There are two main methods for fitting distribution parameters to life data. Each has advantages depending on sample size and data completeness.",
        keyPoints: [
          "Rank Regression (RRX/RRY): plots median ranks on Weibull probability paper, fits a line by least squares. Simple and visual.",
          "Maximum Likelihood Estimation (MLE): maximises the likelihood function L(β,η|data). Preferred for large samples and censored data.",
          "MLE handles censored (suspended) data naturally — each unit contributes its own likelihood term.",
          "For small samples (n < 20), MLE can be biased; unbiased corrections (Hirose) are available.",
          "Median ranks for rank regression: F_i ≈ (i–0.3)/(n+0.4) (Benard's approximation).",
          "Fisher Matrix confidence bounds (from MLE) are asymmetric and more accurate than regression bounds.",
        ],
        takeaway: "Use MLE for any dataset with suspensions or large samples. Use rank regression to visually validate the distribution fit.",
      },
      {
        id: "lda-4", title: "Reading Probability Plots", duration: "15 min",
        summary: "A probability plot is the primary graphical diagnostic tool in life data analysis. Understanding how to read one is essential for any reliability engineer.",
        keyPoints: [
          "Weibull probability paper linearises the Weibull CDF: the slope of the fitted line equals β.",
          "A straight line on Weibull paper confirms the Weibull assumption. Curves indicate wrong distribution or mixed populations.",
          "Upward curve on a Weibull plot → consider 3-parameter Weibull or Lognormal.",
          "Data points forming two distinct lines → mixed population (e.g., two failure modes).",
          "Confidence bounds around the line show estimation uncertainty — wider bounds mean less data.",
          "The y-intercept at the 63.2% line directly reads off η.",
        ],
        takeaway: "Plot your data before fitting. The shape of the cloud of points often reveals the failure mechanism before any parameters are estimated.",
      },
      {
        id: "lda-5", title: "Confidence Bounds", duration: "12 min",
        summary: "Confidence bounds quantify uncertainty in reliability estimates. They are essential for making conservative design decisions.",
        keyPoints: [
          "Two types: bounds on parameters (β, η) and bounds on reliability metrics (R(t), B-life).",
          "One-sided lower confidence bound on R(t) is the key value for reliability demonstration.",
          "Fisher Matrix bounds: derived from the covariance matrix of MLE estimates. Fast but approximate.",
          "Likelihood Ratio bounds: more accurate especially for small samples. Preferred by MIL-HDBK-189.",
          "90% two-sided confidence bounds = 95% one-sided bounds (each tail holds 5%).",
          "Wider bounds = more uncertainty = need more test data or longer test duration.",
        ],
        takeaway: "Always use one-sided lower bounds when making reliability claims. Upper bounds are not conservative for reliability.",
      },
      {
        id: "lda-6", title: "Competing Failure Modes", duration: "14 min",
        summary: "When a product can fail by multiple independent mechanisms, each mode must be analysed separately — a simple combined fit leads to incorrect conclusions.",
        keyPoints: [
          "System CDF with independent modes: F_sys(t) = 1 – [1–F₁(t)][1–F₂(t)]…[1–Fₙ(t)].",
          "Treat failures from other modes as suspensions when fitting a given mode's distribution.",
          "Never pool all failure times and fit one distribution when multiple mechanisms are present.",
          "Competing risks analysis reveals which mode dominates at short vs. long life.",
          "Corrective actions for the dominant mode may cause a previously masked mode to emerge.",
          "Probability plots for each mode should be checked separately for linearity.",
        ],
        takeaway: "Confirm failure mode identity for every data point. Mixed-mode datasets produce meaningless fits if not separated first.",
      },
      {
        id: "lda-7", title: "Hands-on: Fitting Real Failure Data", duration: "25 min",
        summary: "Step-by-step walkthrough of entering failure/suspension data into the Life Data module, selecting a distribution, fitting parameters, and reading reliability metrics.",
        keyPoints: [
          "Step 1: Collect times-to-failure and times of suspensions (unfailed units pulled from test).",
          "Step 2: Create a new analysis in ReliaSuite → enter data points with F (failure) or S (suspension) flag.",
          "Step 3: Select distribution (start with Weibull) and estimation method (MLE recommended).",
          "Step 4: Click Compute — the system fits β, η and displays R(t), h(t), and probability plots.",
          "Step 5: Read B10 life, MTTF, and R(t) at mission time from the Parameters tab.",
          "Step 6: Check the probability plot for linearity. If not linear, try Lognormal or 3-parameter Weibull.",
        ],
        takeaway: "Practice with the SAE bearing dataset: 12 failures at [17.88, 28.92, 33.0, 41.52, 42.12, 45.6, 48.4, 51.84, 51.96, 54.12, 55.56, 67.8] Mhours. Fit Weibull MLE.",
      },
    ],
  },
  {
    id: "rbd",
    title: "Reliability Block Diagrams",
    subtitle: "System-level reliability modeling",
    icon: GitMerge,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    level: "Intermediate",
    duration: "1 h 45 min",
    description: "Model complex systems as series, parallel, k-of-n, and bridge configurations. Compute system reliability R(t) and MTTF, identify critical components, and visualise reliability allocation.",
    toolHref: "/rbd",
    resources: [{ label: "BlockSim Quick Reference", resourceId: "qt-blocksim", type: "pdf" }],
    lessons: [
      {
        id: "rbd-1", title: "Series vs. Parallel Configurations", duration: "14 min",
        summary: "The two fundamental RBD building blocks are series (no redundancy) and parallel (active redundancy). All complex systems are combinations of these.",
        keyPoints: [
          "Series: R_sys = ∏ Rᵢ. Adding components in series always lowers system reliability.",
          "Parallel: R_sys = 1 – ∏(1–Rᵢ). Adding parallel paths always raises system reliability.",
          "A series system of n=10 components each at R=0.99 gives R_sys = 0.99¹⁰ ≈ 0.904.",
          "Two parallel paths each at R=0.9 gives R_sys = 1–(0.1)² = 0.99.",
          "Mixed series-parallel: reduce the diagram by replacing subgroups with their equivalent block reliability.",
          "Conditional decomposition handles non-reducible (bridge) configurations.",
        ],
        takeaway: "Series systems are fragile — reliability degrades quickly with added components. Parallel redundancy dramatically improves reliability but adds cost and weight.",
      },
      {
        id: "rbd-2", title: "k-of-n Redundancy", duration: "12 min",
        summary: "k-of-n (also written r/n or majority voting) is a generalisation of parallel redundancy where the system works if at least k of n identical components are functional.",
        keyPoints: [
          "R_kofn = Σᵢ₌ₖⁿ C(n,i) Rⁱ (1–R)^(n–i) — binomial distribution.",
          "1-of-n: standard parallel (system fails when ALL fail). n-of-n: series (system fails when ANY fails).",
          "2-of-3 voting is common in safety-critical avionics and process control (eliminates single-point failures while tolerating one failure).",
          "k-of-n assumes identical, independent components with the same R(t).",
          "For non-identical components, use conditional probability or Monte Carlo simulation.",
          "Standby redundancy (cold/warm/hot standby) differs from active k-of-n — the switch reliability matters.",
        ],
        takeaway: "2-of-3 is the go-to for safety voting logic. It tolerates one failure while requiring two simultaneous failures to cause a system-level failure.",
      },
      {
        id: "rbd-3", title: "Component Importance Measures", duration: "18 min",
        summary: "Importance measures rank components by their contribution to system reliability, directing design effort and maintenance resources to where they matter most.",
        keyPoints: [
          "Birnbaum Importance (BI): rate of change of R_sys with respect to Rᵢ = ∂R_sys/∂Rᵢ. Shows sensitivity.",
          "Criticality Importance (CI): accounts for component's current reliability. CI = BI × (Rᵢ/R_sys).",
          "Risk Achievement Worth (RAW): how much R_sys degrades if component i fails (Rᵢ=0). Targets maintenance priority.",
          "Risk Reduction Worth (RRW): how much R_sys improves if component i becomes perfect (Rᵢ=1). Targets design investment.",
          "Fussell-Vesely: fraction of system unreliability caused by component i's failure.",
          "All importance measures are instantaneous values at time t — they change over the mission.",
        ],
        takeaway: "Use RAW to prioritise maintenance (which failures hurt most right now?) and RRW to prioritise design improvements (which components have the biggest upside?).",
      },
      {
        id: "rbd-4", title: "Building an RBD in ReliaSuite", duration: "20 min",
        summary: "Step-by-step guide to creating a Reliability Block Diagram in the ReliaSuite RBD module and computing system-level reliability metrics.",
        keyPoints: [
          "Step 1: Create a new diagram — give it a name and description.",
          "Step 2: Add blocks for each component. Enter the Weibull parameters (β, η) or reliability at mission time.",
          "Step 3: Connect blocks with series/parallel paths. The diagram auto-renders with color coding.",
          "Step 4: Click Compute — system R(t), MTTF, and the R(t) curve are calculated automatically.",
          "Step 5: Review color coding: green (R > 95%), yellow (80–95%), orange (60–80%), red (< 60%).",
          "Step 6: Adjust individual block reliabilities to perform what-if analysis and reliability allocation.",
        ],
        takeaway: "Start simple — model the top-level architecture first. Then drill down into sub-systems as more component data becomes available.",
      },
      {
        id: "rbd-5", title: "System MTTF Calculation", duration: "16 min",
        summary: "System MTTF is derived analytically from the RBD structure and component life distributions. It is the expected time to first system failure.",
        keyPoints: [
          "Series system MTTF (exponential components): MTTF_sys = 1 / (λ₁ + λ₂ + … + λₙ).",
          "Parallel system MTTF (exponential): MTTF_sys = MTTF × (1 + 1/2 + … + 1/n) — diminishing returns with more redundancy.",
          "For Weibull components, MTTF = η × Γ(1 + 1/β). Series MTTF must be computed numerically.",
          "MTTF applies only to non-repairable systems. For repairable systems, use MTBF.",
          "Do not confuse MTTF with B50 life — they are equal only for the exponential distribution.",
          "System MTTF computed in ReliaSuite integrates the R_sys(t) curve numerically.",
        ],
        takeaway: "MTTF is a single-point summary. Always report the full R(t) curve — a system with high MTTF can still have poor early reliability if β < 1.",
      },
      {
        id: "rbd-6", title: "Reliability Allocation", duration: "15 min",
        summary: "Reliability allocation distributes the top-level system reliability target down to subsystems and components, giving each design team a quantitative requirement to meet.",
        keyPoints: [
          "Equal allocation: R_i = (R_sys_target)^(1/n). Simple but ignores complexity and cost differences.",
          "AGREE method: allocates based on number of modules and their importance (weighting factors).",
          "Minimum effort allocation: harder allocations go to components where improvement is cheapest.",
          "Feasibility allocation: check whether the allocated R_i is achievable given the technology.",
          "Iterate: after initial design, re-compute R_sys and re-allocate if target is missed.",
          "Allocation must flow down to component level and be reflected in component specifications.",
        ],
        takeaway: "Reliability allocation forces a contractual agreement between system and component engineers. Do it early — changing component specs late in design is expensive.",
      },
      {
        id: "rbd-7", title: "Case Study: Aircraft Hydraulic System", duration: "20 min",
        summary: "Walk through a real-world RBD analysis of a dual-channel aircraft hydraulic system, including redundancy evaluation, importance analysis, and compliance with an R(t) > 0.9999 requirement.",
        keyPoints: [
          "System architecture: two independent hydraulic channels, each with pump + actuator. Cross-connected check valves.",
          "Single-channel R(t=1000h) = 0.98. Dual-channel parallel R_sys = 1–(0.02)² = 0.9996.",
          "Check valve failure (series with both channels) reduces R_sys to 0.9996 × 0.999 = 0.9986 — misses target.",
          "Corrective action: add backup manual check valve in parallel → system meets 0.9999 target.",
          "Birnbaum importance identifies the check valve as the most critical single component.",
          "Lesson: redundancy at the subsystem level does not help if a series element exists downstream.",
        ],
        takeaway: "Always trace the series path through a redundant architecture. A single unprotected series component can negate the benefit of expensive redundancy elsewhere.",
      },
    ],
  },
  {
    id: "fmea",
    title: "Failure Mode & Effects Analysis",
    subtitle: "FMEA / DFMEA / PFMEA",
    icon: ShieldAlert,
    color: "text-red-600 bg-red-50 dark:bg-red-950/40",
    level: "Intermediate",
    duration: "2 h 05 min",
    description: "Conduct systematic FMEAs to identify failure modes, assess severity, occurrence, and detection (SOD), calculate RPN, and prioritise corrective actions — aligned with AIAG & VDA FMEA standards.",
    toolHref: "/fmea",
    resources: [{ label: "XFMEA / RCM Quick Reference", resourceId: "qt-xfmea", type: "pdf" }],
    lessons: [
      {
        id: "fmea-1", title: "FMEA Purpose & Standards", duration: "12 min",
        summary: "FMEA is a proactive risk assessment tool used to identify potential failures before they occur, enabling targeted design and process improvements.",
        keyPoints: [
          "FMEA was developed by the US military in MIL-P-1629 (1949) and is now embedded in virtually every quality standard.",
          "Key standards: AIAG-VDA FMEA Handbook (2019), SAE J1739, IEC 60812, MIL-STD-1629A.",
          "FMEA types: DFMEA (Design), PFMEA (Process), FMECA (adds Criticality analysis), Functional FMEA (system level).",
          "FMEA is an input to: control plans, DVP&R, inspection plans, and warranty/recall prevention programmes.",
          "FMEA must be a team activity — involving design, manufacturing, quality, and suppliers.",
          "Timing: DFMEA starts at concept; PFMEA starts at process design. Both are living documents.",
        ],
        takeaway: "FMEA is only valuable if actions are taken and tracked to closure. A shelf-ware FMEA is a liability, not an asset.",
      },
      {
        id: "fmea-2", title: "Severity, Occurrence, Detection Ratings", duration: "18 min",
        summary: "The three FMEA rating scales (S, O, D) are defined criteria that must be applied consistently across all engineers and projects.",
        keyPoints: [
          "Severity (S): impact of the failure effect on the customer or next operation. 1=no effect, 10=safety/regulatory impact. Rating does NOT change without a design change.",
          "Occurrence (O): likelihood that the cause will occur given current design controls. 1=unlikely, 10=almost certain.",
          "Detection (D): ability of current controls to detect the cause or failure mode before reaching the customer. 1=almost certain to detect, 10=no detection control.",
          "AIAG-VDA 2019 ratings are more descriptive than AIAG 4th edition — use function-based descriptions.",
          "Severity 9/10 always requires a review, regardless of O and D scores.",
          "Occurrence ratings should be grounded in actual data (field failure rates, process Cpk) not gut feel.",
        ],
        takeaway: "Never let 'low detection' compensate for high severity. Detection controls catch problems — they don't prevent them. Prevention (reducing Occurrence) is always preferable.",
      },
      {
        id: "fmea-3", title: "RPN Calculation & Limitations", duration: "14 min",
        summary: "Risk Priority Number (RPN = S × O × D) is the traditional FMEA prioritisation metric, but it has well-documented limitations that engineers must understand.",
        keyPoints: [
          "RPN range: 1 to 1000. Higher = higher priority. Typical action thresholds: RPN > 100–200 (organisation-specific).",
          "Problem 1: Same RPN can mean very different risks. S=10, O=1, D=1 (RPN=10) is more critical than S=1, O=10, D=10 (RPN=100).",
          "Problem 2: RPN is not additive — you cannot sum RPNs across failure modes.",
          "Problem 3: RPN scales are ordinal, not cardinal — doubling S does not mean twice the severity.",
          "AIAG-VDA 2019 introduced Action Priority (AP): AP=High means action required regardless of RPN.",
          "AP is based primarily on Severity, then Occurrence, with Detection as a tiebreaker.",
        ],
        takeaway: "Always address all S=9 and S=10 failure modes regardless of their RPN. High Severity + Low Detection is a hidden risk that RPN thresholds can miss.",
      },
      {
        id: "fmea-4", title: "AIAG-VDA FMEA 5-Step Approach", duration: "20 min",
        summary: "The 2019 AIAG-VDA standard restructured FMEA into a systematic 7-step process (FMEA-MSR included). The core 5 steps ensure traceability from function to action.",
        keyPoints: [
          "Step 1 – Planning & Preparation: scope, team, timeline, boundary diagram.",
          "Step 2 – Structure Analysis: system, subsystem, and component hierarchy. P-diagram for inputs/outputs/noise.",
          "Step 3 – Function Analysis: what does each element do? Function net links items to functions.",
          "Step 4 – Failure Analysis: failure mode (what goes wrong?), effect (impact on customer), cause (why does it happen?).",
          "Step 5 – Risk Analysis: SOD ratings, current controls, AP assignment.",
          "Step 6 – Optimisation: recommended actions, responsibility, deadline, re-rated AP after action.",
          "Step 7 – Results Documentation: sign-off, lessons-learned capture, FMEA history file.",
        ],
        takeaway: "The function analysis step (Step 3) is the most commonly skipped and the most valuable. Documenting intended functions makes failure modes obvious.",
      },
      {
        id: "fmea-5", title: "DFMEA vs PFMEA vs FMECA", duration: "16 min",
        summary: "Different FMEA types address different aspects of the product lifecycle. Understanding when to use each is critical for a complete risk picture.",
        keyPoints: [
          "DFMEA: design-related failures. Responsibility: design engineering. Controls: design changes, redundancy, derating.",
          "PFMEA: manufacturing process failures. Responsibility: manufacturing/process engineering. Controls: process parameters, inspection, error-proofing (poka-yoke).",
          "FMECA (MIL-STD-1629A): adds quantitative criticality analysis. Criticality = λₚ × α × β × t. Used in defence and aerospace.",
          "Functional FMEA (system-level): analyses functions, not hardware. Output feeds into RBD and FTA.",
          "FMEA vs FTA: FMEA is bottom-up (inductive); FTA is top-down (deductive). Both are complementary.",
          "Interface FMEA: analyses failure modes at the boundary between two subsystems — often overlooked.",
        ],
        takeaway: "A complete risk picture requires both DFMEA and PFMEA. A perfect design can still fail in production, and a robust process cannot fix a flawed design.",
      },
      {
        id: "fmea-6", title: "Hands-on: Building an FMEA Worksheet", duration: "25 min",
        summary: "Step-by-step guide to creating a new FMEA study in ReliaSuite, entering failure modes, rating SOD, and reviewing the risk matrix.",
        keyPoints: [
          "Step 1: Create new FMEA study → enter system name, revision, and lead engineer.",
          "Step 2: Add failure modes — each row has: Item/Function, Failure Mode, Effect, Cause, Current Controls.",
          "Step 3: Rate each cause row with S, O, D on 1–10 scales. RPN calculates automatically.",
          "Step 4: Review the 10×10 risk matrix — dots cluster in the high-risk zone highlight problem areas.",
          "Step 5: Add recommended actions with owner and due date. Re-rate O and D after action closure.",
          "Step 6: KPI bar shows total modes, critical (AP=High), high (AP=Medium), and average RPN.",
        ],
        takeaway: "Target the upper-right corner of the risk matrix first (high S, high O). Then work through AP=High items systematically before addressing medium-priority items.",
      },
      {
        id: "fmea-7", title: "Action Priority vs RPN", duration: "12 min",
        summary: "The AIAG-VDA 2019 Action Priority (AP) system replaces RPN thresholds with a structured table that correctly handles high-severity failure modes.",
        keyPoints: [
          "AP=High: action required. Reassess design/process regardless of current controls.",
          "AP=Medium: action recommended. Justify if no action is taken.",
          "AP=Low: action at team's discretion. Document rationale if not acting.",
          "AP lookup table: rows = S rating, columns = O rating, cells = D rating ranges mapped to AP level.",
          "All S=9/10 failure modes with O ≥ 2 have AP=High regardless of Detection.",
          "AP system is more auditable than RPN — less susceptible to gaming (e.g., inflating D to reduce RPN).",
        ],
        takeaway: "If your organisation still uses only RPN, propose adding AP to your FMEA template. The transition is straightforward and better aligns with current standards.",
      },
      {
        id: "fmea-8", title: "Functional vs Failure-Based FMEA", duration: "14 min",
        summary: "Traditional FMEAs start from hardware. Functional FMEAs start from system functions — making them more thorough and less prone to missing failure modes.",
        keyPoints: [
          "Failure-based FMEA: list components → identify how each can fail. Risk: misses failure modes not tied to a specific part.",
          "Functional FMEA: define required functions → identify function failures → identify causes. More complete.",
          "P-Diagram: maps system inputs, noise factors, control factors, and outputs. Drives failure mode identification.",
          "Boundary Diagram: defines scope of the FMEA — what is in/out of the analysis boundary.",
          "Interface Matrix: identifies all interfaces between sub-systems — a systematic source of failure modes.",
          "Functional FMEAs are required by AIAG-VDA 2019 at the system and subsystem level.",
        ],
        takeaway: "Build the functional model before writing failure modes. An FMEA without a function model is just a list of guesses.",
      },
    ],
  },
  {
    id: "fracas",
    title: "FRACAS",
    subtitle: "Failure Reporting & Corrective Action",
    icon: Activity,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    level: "Beginner",
    duration: "1 h 20 min",
    description: "Implement a closed-loop failure reporting process. Learn how to capture, triage, investigate, and resolve field failures efficiently to drive reliability growth across the product lifecycle.",
    toolHref: "/fracas",
    resources: [],
    lessons: [
      {
        id: "fracas-1", title: "FRACAS Fundamentals", duration: "14 min",
        summary: "FRACAS is the systematic process for capturing, analysing, and correcting failures to drive reliability improvement. Without FRACAS, every failure is a lost learning opportunity.",
        keyPoints: [
          "FRACAS = Failure Reporting, Analysis, and Corrective Action System.",
          "Purpose: ensure every failure is captured, root-caused, and corrected — and that corrective actions are verified effective.",
          "Required by: MIL-HDBK-785B, MIL-STD-2165, AS9100, IATF 16949, and most defence contracts.",
          "A FRACAS database is the primary input to reliability growth models (Crow-AMSAA).",
          "FRACAS must be culturally supported — engineers must feel safe reporting failures without blame.",
          "Closed-loop FRACAS: the system is not closed until the corrective action effectiveness has been verified.",
        ],
        takeaway: "FRACAS is only as good as the data quality. Mandate failure reporting from day one of development testing, not just from field operations.",
      },
      {
        id: "fracas-2", title: "Failure Report Lifecycle", duration: "12 min",
        summary: "Every failure report follows a defined lifecycle from initial capture through root cause analysis, corrective action, verification, and closure.",
        keyPoints: [
          "Open: failure event is captured with description, date, system, part number, and symptoms.",
          "Investigating: engineering resources assigned, investigation begins, fault confirmed or not confirmed.",
          "Root Cause Identified: root cause documented using an approved RCA method.",
          "Corrective Action In Progress: action assigned to an owner with a due date.",
          "Verification: corrective action effectiveness verified by test, inspection, or analysis.",
          "Closed: verified effective. Report archived. Lessons learned extracted.",
          "ReliaSuite FRACAS tracks status, severity, system affected, and provides status/severity analytics.",
        ],
        takeaway: "Mean Time to Close (MTTC) is a key FRACAS KPI. Long MTTC = slow learning = continued field failures.",
      },
      {
        id: "fracas-3", title: "Root Cause Analysis Methods", duration: "20 min",
        summary: "RCA is the analytical step in FRACAS that identifies the underlying cause of a failure — not just the symptom. Multiple structured methods are available.",
        keyPoints: [
          "5 Whys: ask 'Why?' five times to drill from symptom to root cause. Simple, fast, effective for simple problems.",
          "Ishikawa (Fishbone) Diagram: maps potential causes across 6M categories (Machine, Method, Material, Man, Measurement, Mother Nature).",
          "Fault Tree Analysis (FTA): top-down deductive logic tree linking system failure to basic events using AND/OR gates.",
          "Is/Is Not Analysis: systematically narrows the problem by defining what it IS and what it is NOT.",
          "Physical Root Cause: the material/mechanical cause (e.g., fatigue crack). Must be supported by physical evidence.",
          "Latent Root Cause: the management or system failure that allowed the physical cause to exist (e.g., no design review checklist).",
        ],
        takeaway: "Never close an RCA at the physical root cause alone. Address the latent cause — the systemic gap that let the problem slip through — to prevent recurrence.",
      },
      {
        id: "fracas-4", title: "8D Problem Solving", duration: "18 min",
        summary: "8D (Eight Disciplines) is the standard structured problem-solving methodology used in automotive and aerospace for resolving chronic failures.",
        keyPoints: [
          "D1: Form a cross-functional team with the skills to solve the problem.",
          "D2: Describe the problem — what, where, when, how many (Is/Is Not).",
          "D3: Implement containment actions to protect the customer while investigation proceeds.",
          "D4: Identify and verify root cause (physical and latent).",
          "D5: Choose and verify corrective action — test that it eliminates the root cause.",
          "D6: Implement and validate permanent corrective action.",
          "D7: Prevent recurrence — update FMEA, standards, training, design guidelines.",
          "D8: Recognise the team. Close the 8D report.",
        ],
        takeaway: "D7 (prevent recurrence by updating standards) is the most frequently skipped step and the most important for long-term reliability improvement.",
      },
      {
        id: "fracas-5", title: "Corrective & Preventive Actions (CAPA)", duration: "15 min",
        summary: "CAPA is the formal system for documenting, tracking, and verifying corrective and preventive actions arising from failures, audits, and risk analyses.",
        keyPoints: [
          "Corrective Action (CA): eliminates the cause of a detected non-conformity (reactive).",
          "Preventive Action (PA): eliminates the cause of a potential non-conformity before it occurs (proactive).",
          "CAPA timeliness: critical failures need CA within 24–48 hours; non-critical within agreed SLA.",
          "Effectiveness criteria must be defined before closing a CAPA — how will you know it worked?",
          "CAPA data should flow back into the FMEA and control plan to prevent recurrence.",
          "ISO 9001:2015, IATF 16949, and AS9100 all require documented CAPA processes.",
        ],
        takeaway: "Every CAPA must have a measurable effectiveness criterion. 'Update the procedure' is not a corrective action — 'retrain all operators and verify compliance within 30 days' is.",
      },
      {
        id: "fracas-6", title: "Trend Analysis & Reliability Growth", duration: "16 min",
        summary: "FRACAS data is the raw material for reliability growth analysis. Tracking failure rates over time shows whether corrective actions are actually working.",
        keyPoints: [
          "Cumulative failure plot: plot failure number vs. cumulative test time. Concave down = reliability growth.",
          "Crow-AMSAA: fit a power law to cumulative failures vs. time. Slope β<1 indicates improvement.",
          "Failure rate trend: compute λ(t) in successive time intervals. A decreasing trend confirms growth.",
          "Mean Time Between Failure (MTBF) tracking: rolling 90-day MTBF is a common field KPI.",
          "Pareto analysis: identify the top 3–5 failure modes driving the most events. Attack them first.",
          "FRACAS data feeds reliability predictions and warranty cost forecasting models.",
        ],
        takeaway: "Review your Crow-AMSAA plot at every programme review. If the slope flattens, reliability growth has stalled — investigate whether corrective actions are being implemented.",
      },
      {
        id: "fracas-7", title: "Using ReliaSuite FRACAS Module", duration: "18 min",
        summary: "Step-by-step guide to logging failures, tracking lifecycle status, and using the analytics dashboard in the ReliaSuite FRACAS module.",
        keyPoints: [
          "Step 1: Click 'Report Issue' → fill in title, description, system, date of failure, and severity.",
          "Step 2: The report is created with status 'Open'. Assign to an investigator.",
          "Step 3: Update status to 'Investigating' once a team member picks it up.",
          "Step 4: Document root cause findings in the description. Update severity if needed.",
          "Step 5: Set status to 'Corrective Action' once an action is assigned with an owner and due date.",
          "Step 6: Verify effectiveness and set status to 'Closed'. The KPI cards and charts update automatically.",
        ],
        takeaway: "Use the status distribution donut chart weekly. A growing 'Open' segment means issues are piling up faster than they're being resolved — escalate immediately.",
      },
    ],
  },
  {
    id: "sn",
    title: "S-N Curve Analysis",
    subtitle: "Fatigue life — Wöhler curves",
    icon: TrendingDown,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
    level: "Advanced",
    duration: "2 h 30 min",
    description: "Fit Wöhler (S-N) curves to fatigue test data using maximum likelihood methods from the pylife library. Estimate the endurance limit, fatigue slope k, and characteristic fatigue life N_D for structural components.",
    toolHref: "/sn-analysis",
    resources: [],
    lessons: [
      {
        id: "sn-1", title: "Fatigue Failure Mechanisms", duration: "16 min",
        summary: "Fatigue is the progressive, localised structural damage that occurs under cyclic loading. It accounts for approximately 90% of all metallic structural failures.",
        keyPoints: [
          "Three stages of fatigue: crack initiation (at stress concentrations), crack propagation (stable growth), final fracture.",
          "Fatigue is driven by cyclic stress amplitude, not just maximum stress — a part can fail below its static yield stress.",
          "Stress ratio R = σ_min / σ_max. R=–1 is fully reversed (zero mean stress); R=0 is pulsating tension.",
          "Surface condition, notch geometry, residual stress, and environment all strongly affect fatigue life.",
          "High-Cycle Fatigue (HCF): N > 10⁴ cycles, elastic strains dominate. S-N curve analysis is appropriate.",
          "Low-Cycle Fatigue (LCF): N < 10⁴ cycles, plastic strains dominate. Use ε-N (strain-life) approach.",
        ],
        takeaway: "Inspect fatigue fracture surfaces — beach marks (macroscopic) and striations (microscopic, one per cycle) confirm fatigue and can indicate crack origin and growth rate.",
      },
      {
        id: "sn-2", title: "S-N Curve Shape & Parameters", duration: "18 min",
        summary: "The S-N (Wöhler) curve plots stress amplitude vs. cycles to failure on log-log axes. Its shape and parameters characterise the fatigue behaviour of a material or component.",
        keyPoints: [
          "Log-log linear region: log S = log C – (1/k) log N, where k is the fatigue slope (negative inverse of line slope).",
          "Knee point (N_D, S_D): for ferritic steels, the curve flattens below the endurance limit S_D at N_D ≈ 10⁶–10⁷ cycles.",
          "Non-ferrous materials (aluminium, titanium): no true endurance limit — the curve continues to slope downward.",
          "Scatter in fatigue data: standard deviation of log N at a given stress is typically T_s ≈ 1.5–2.5 decades.",
          "Statistical S-N curves: P-S-N curves give reliability at a given confidence level (e.g., 90% survival at 95% confidence).",
          "k parameter: typical range 3 (brittle, steep) to 20 (ductile aluminium, shallow slope).",
        ],
        takeaway: "k=5 for welded steel, k=7 for notched steel, k=10 for polished steel, k=12–15 for aluminium. Know your material before interpreting a fit.",
      },
      {
        id: "sn-3", title: "Wöhler Curve Fitting Methods", duration: "22 min",
        summary: "Fitting an S-N curve to experimental data requires statistical methods that account for scatter and run-out (unfailed) specimens.",
        keyPoints: [
          "Run-outs (specimens that did not fail at the test cycle limit) must be treated as censored observations — like suspensions in Weibull analysis.",
          "Maximum Likelihood Estimation: fits the slope k and scatter parameter T_s simultaneously, handling run-outs correctly.",
          "Staircase method (Dixon-Mood): specific test protocol for estimating the endurance limit S_D using run-outs near the knee.",
          "Probit method: models probability of failure vs. stress at a fixed cycle count — gives a stress-based CDF.",
          "pylife (Bosch Research): open-source Python library implementing Basquin's law MLE fitting used in ReliaSuite.",
          "Confidence intervals on k and S_D are derived from the Fisher information matrix of the MLE.",
        ],
        takeaway: "Never discard run-outs — they carry as much information about the endurance limit as failure data. An S-N fit ignoring run-outs is biased towards shorter life.",
      },
      {
        id: "sn-4", title: "Statistical Scatter in Fatigue Data", duration: "20 min",
        summary: "Fatigue test data is inherently scattered due to microstructural variability, surface condition, and test machine tolerances. Quantifying this scatter is essential for safe design.",
        keyPoints: [
          "Scatter factor T_s = N_90% / N_10% at a given stress level. Typical values: T_s = 1:5 for steel, 1:10 for welded joints.",
          "Log-normal distribution is the standard model for scatter in fatigue life at a fixed stress.",
          "Design allowable: use the B10 life (10th percentile) or a specified reliability level (e.g., R=99.9%).",
          "Scatter is larger for welded and notched specimens than for smooth polished specimens.",
          "Combined scatter (stress + strength): if applied stress also has scatter, overlap of stress and strength distributions gives the probability of failure.",
          "Gaussian interference model: P_f = Φ[(μ_strength – μ_stress) / √(σ²_strength + σ²_stress)].",
        ],
        takeaway: "Design to P10 fatigue strength (10th percentile), not mean. For safety-critical structures, design to P1 or even P0.1.",
      },
      {
        id: "sn-5", title: "Endurance Limit & Run-outs", duration: "16 min",
        summary: "The endurance limit S_D is the stress amplitude below which a ferrous material can theoretically withstand infinite cycles. It is a critical design parameter for rotating machinery.",
        keyPoints: [
          "Theoretical endurance limit S_e ≈ 0.5 × UTS for steels with UTS < 1400 MPa.",
          "For UTS > 1400 MPa (high-strength steels), S_e does not continue to increase — defects limit fatigue.",
          "Endurance limit modifying factors (Marin equation): S_e = Cₐ × Cᵦ × Cᵧ × Cᵧ × S_e' where C factors account for surface, size, loading, temperature, reliability.",
          "Run-outs are specimens tested beyond N_D without failure. They define the lower bound of the endurance limit.",
          "Staircase test: most efficient protocol for precisely estimating S_D. Alternating failure/run-out near the knee.",
          "Components under variable amplitude loading (see Miner's rule) cannot rely on the endurance limit — all cycles cause some damage.",
        ],
        takeaway: "The endurance limit is a material property for smooth polished specimens. Real components can have S_D significantly lower due to surface roughness, notches, and residual stress.",
      },
      {
        id: "sn-6", title: "Mean Stress Correction (Goodman/Gerber)", duration: "18 min",
        summary: "S-N data is typically measured at R=–1 (zero mean stress). Real components often have a non-zero mean stress, which must be accounted for with a mean stress correction model.",
        keyPoints: [
          "Modified Goodman line: σ_a/S_e + σ_m/UTS = 1. Conservative, widely used in design codes.",
          "Gerber parabola: σ_a/S_e + (σ_m/UTS)² = 1. Less conservative, better fit for ductile materials.",
          "Soderberg line: σ_a/S_e + σ_m/S_y = 1. Most conservative (uses yield strength). Used for zero-tolerance designs.",
          "Compressive mean stress is beneficial — it extends fatigue life (basis for shot-peening).",
          "Tensile mean stress reduces fatigue life — critical for welded joints which have residual tensile stress.",
          "Walker model: more accurate than Goodman for variable R-ratio datasets. Uses a material-specific γ exponent.",
        ],
        takeaway: "Goodman is the standard for preliminary design. Switch to Gerber or Walker once test data at multiple R-ratios is available.",
      },
      {
        id: "sn-7", title: "Miner's Rule & Damage Accumulation", duration: "20 min",
        summary: "Real components experience variable amplitude loading — not constant amplitude. Miner's Rule is the simplest model for accumulating fatigue damage under spectrum loading.",
        keyPoints: [
          "Miner's Rule: D = Σ(nᵢ/Nᵢ). Failure predicted when D = 1.",
          "nᵢ = applied cycles at stress level Sᵢ. Nᵢ = cycles to failure at Sᵢ from the S-N curve.",
          "Conservative interpretation: design for D_critical = 0.3–0.5 (observed failures often occur at D < 1).",
          "Load spectrum: a histogram of stress amplitudes and cycle counts for one mission or one year of operation.",
          "Rainflow counting algorithm: converts a variable-amplitude time history into a spectrum of stress cycles.",
          "Miner's Rule is non-conservative for block loading where high stresses precede low stresses (interaction effects).",
        ],
        takeaway: "Miner's Rule is simple but imperfect. Always validate with a representative spectrum test before committing to a life prediction.",
      },
      {
        id: "sn-8", title: "Hands-on: Fitting SAE 4340 Data", duration: "22 min",
        summary: "Step-by-step walkthrough of entering fatigue test data into the ReliaSuite S-N module and interpreting the fitted Wöhler curve for SAE 4340 steel.",
        keyPoints: [
          "Dataset: SAE 4340 axial fatigue, R=–1, 11 data points spanning 10³–10⁷ cycles.",
          "Step 1: Open S-N Curve Analysis → New Analysis → name 'SAE 4340 Steel – R=–1'.",
          "Step 2: Enter data points (stress amplitude in MPa, cycles). Mark run-outs with the run-out flag.",
          "Step 3: Click Compute — pylife fits k and N_D by MLE. Expected: k ≈ 12.7, N_D ≈ 3.45M cycles, S_D ≈ 546 MPa.",
          "Step 4: Inspect the S-N Curve tab — fitted line, data points, and confidence band are plotted on log-log axes.",
          "Step 5: Read results from the Parameters tab. Compare to published values for SAE 4340.",
          "Step 6: Apply Goodman correction for a component operating at mean stress σ_m = 200 MPa.",
        ],
        takeaway: "S_D ≈ 546 MPa for SAE 4340 polished specimen at R=–1. For a machined component with surface factor C_s=0.8, design S_D = 0.8 × 546 ≈ 437 MPa.",
      },
      {
        id: "sn-9", title: "pylife Integration in ReliaSuite", duration: "18 min",
        summary: "ReliaSuite uses the pylife open-source library (Bosch Research) for all S-N curve computations, running in a Python compute engine exposed via a REST API.",
        keyPoints: [
          "pylife (github.com/boschresearch/pylife): Python library for probabilistic fatigue life analysis.",
          "Key pylife module: pylife.materiallaws.WoehlerCurve — implements Basquin's law MLE fitting.",
          "ReliaSuite Python engine runs FastAPI on port 8000. The Node.js API server forwards compute requests via HTTP.",
          "Inputs to pylife: array of (load, cycles, run_out) tuples. Load = stress amplitude in MPa.",
          "Outputs: k (slope), N_D (knee cycles), S_D (endurance stress), T_S (scatter).",
          "All computations are server-side — consistent with project architecture (no client-side statistics).",
        ],
        takeaway: "The pylife stack gives ReliaSuite industrial-grade fatigue analysis. Contribute back to pylife if you implement new material models for specific alloys.",
      },
    ],
  },
];

const LEVEL_COLOR: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  Intermediate: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
  Advanced: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400",
  "CRE Part I":   "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  "CRE Part II":  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  "CRE Part III": "bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-400",
  "CRE Part IV":  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400",
  "CRE Part V":   "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400",
};

const ASQ_MODULES: Module[] = [
  {
    id: "cre-1",
    title: "Part I — Reliability Fundamentals",
    subtitle: "Leadership foundations & reliability basics",
    icon: Award,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    level: "CRE Part I",
    duration: "3 h 10 min",
    description: "Covers reliability leadership roles, ethical responsibilities, basic terminology (MTTF, MTBF, availability), root cause analysis, CAPA, product lifecycle stages, cost of poor reliability, Six Sigma, and systems engineering — as defined in the ASQ CRE Body of Knowledge §I.",
    toolHref: "/",
    resources: [],
    lessons: [
      {
        id: "cre-1-1", title: "Benefits of Reliability Engineering", duration: "12 min",
        summary: "Reliability engineering delivers value across the entire product lifecycle by preventing failures, reducing warranty costs, and building customer trust. Understanding these business benefits is essential for justifying reliability investment to management.",
        keyPoints: [
          "Provides capable products that meet customer needs in their actual application environment — avoiding both under-engineering (failures) and over-engineering (cost).",
          "Minimises unscheduled downtime through predictive and preventive practices, reducing cost of ownership.",
          "Reduces warranty costs: reliability improvements directly cut the largest post-sale expense category.",
          "Eliminates/minimises liability exposure from mission failures, injury, or loss of life.",
          "Spares stocking optimisation based on MTBF data reduces inventory costs and prevents stockouts.",
          "Competitive differentiation: higher product reliability is a marketable quality that drives brand preference.",
          "CRE exam tip: benefits questions focus on the business case — tie every benefit to cost, safety, or customer satisfaction.",
        ],
        takeaway: "Reliability engineering is a profit centre, not a cost centre. Frame every investment in terms of warranty savings, liability reduction, or customer retention.",
      },
      {
        id: "cre-1-2", title: "Interrelationship of Safety, Quality & Reliability", duration: "10 min",
        summary: "Safety, quality, and reliability are distinct but deeply interconnected disciplines. The CRE must understand how they overlap and where they differ to communicate effectively across functions.",
        keyPoints: [
          "Quality: conformance to specification at a point in time (static). Reliability: conformance over time (dynamic). Safety: freedom from unacceptable risk of harm.",
          "The quality triangle: quality, cost, and schedule are interdependent — improving one affects the others.",
          "Safety is the subset of reliability where failure consequences include injury or death — S=9/10 in FMEA.",
          "Operations: maintenance, inspections, preventive measures, and restoration all link to reliability targets.",
          "Environmental: reliability analysis must consider end-of-life disposal and environmental impact.",
          "Legal: reliability data creates a defensible record against product liability claims.",
          "Reliability acts as 'mission effectiveness integrator' — connecting design, manufacturing, operations, and safety.",
        ],
        takeaway: "Safety ⊂ Reliability ⊂ Quality in terms of scope — but safety failures are non-negotiable and always take priority regardless of cost or schedule.",
      },
      {
        id: "cre-1-3", title: "Reliability Engineer Leadership Responsibilities", duration: "12 min",
        summary: "The CRE acts as a reliability champion — influencing decisions, communicating risk, and facilitating cross-functional communication across design, manufacturing, and operations teams.",
        keyPoints: [
          "Primary role: identify and manage asset reliability risks that could adversely affect plant or business operations.",
          "Three sub-roles: loss elimination, risk management, and life cycle asset management (LCAM).",
          "Data interpretation and unbiased presentation — CREs translate probability into business language.",
          "Influence behaviour of individuals and groups to achieve reliability goals — often without direct authority.",
          "Explain reliability and safety risks clearly so management can make informed decisions.",
          "Remind associates of ethical responsibilities and support reliability decisions to management.",
          "CREs typically report to Quality and sit in the middle of the organisation — making influence skills as important as technical skills.",
        ],
        takeaway: "A CRE without communication skills cannot lead. The ability to translate technical risk into business impact is what separates good reliability engineers from great ones.",
      },
      {
        id: "cre-1-4", title: "Reliability Engineer Role in the Product Lifecycle", duration: "14 min",
        summary: "The CRE's role changes significantly at each lifecycle phase. Understanding when to apply which tools — and when to escalate — is a core exam topic.",
        keyPoints: [
          "Concept phase: reliability targets set, reliability programme plan (RPP) written, preliminary risk analysis.",
          "Design phase: FMEA, RBD, stress-strength analysis, design reviews (PDR, CDR) with reliability exit criteria.",
          "Development phase: reliability growth testing, DV testing, failure analysis, FRACAS open.",
          "Production phase: PFMEA, process control, burn-in/HASS, supplier reliability assessments.",
          "Operations phase: field failure data collection, FRACAS feedback loop, spare parts strategy.",
          "Disposal phase: reliability data archive, lessons-learned capture, end-of-life failure analysis.",
          "Reliability activities are not sequential — they overlap. FRACAS should run from development through disposal.",
        ],
        takeaway: "The earlier a reliability issue is found in the lifecycle, the cheaper it is to fix. The cost of fixing a failure grows by roughly 10× per lifecycle phase.",
      },
      {
        id: "cre-1-5", title: "Function of Reliability in Engineering", duration: "10 min",
        summary: "Reliability engineering serves multiple analytical and programme functions beyond simply predicting failure rates. The CRE must understand all functions and their interrelationships.",
        keyPoints: [
          "Analysis: improve product/process designs (e.g., redundancy, derating, material selection).",
          "Prediction: probabilistic guidance on component selection, system architecture, and life targets.",
          "Warranty avoidance: reliability analysis directly reduces warranty claims and warranty reserve costs.",
          "Life testing: determines expected end-of-life and supports product disposition decisions.",
          "Manufacturing impact: quantifies how process variability affects product reliability.",
          "Training: ensures reliability tools and methods are understood and correctly applied across functions.",
          "Competitive marketing: verified reliability metrics differentiate products in market communications.",
        ],
        takeaway: "Reliability engineering is both a technical and a business function. The CRE must be comfortable operating in both domains simultaneously.",
      },
      {
        id: "cre-1-6", title: "Ethics in Reliability Engineering", duration: "10 min",
        summary: "ASQ's Code of Ethics defines the professional obligations of reliability engineers to employers, clients, colleagues, and the public. Ethics questions appear on the CRE exam.",
        keyPoints: [
          "Fundamental principle: be honest, impartial, and serve with devotion — employer, clients, and the public.",
          "Use knowledge and skill for the advancement of human welfare and promoting safety and reliability of products.",
          "Relations with the public: promote reliability and safety of all products within your jurisdiction.",
          "Relations with employers/clients: act as a faithful agent; disclose any conflicts of interest.",
          "Indicate adverse consequences to employer/client when your professional judgement is overruled.",
          "Do not disclose confidential business or technical information of any present or former employer without consent.",
          "Do not accept compensation from more than one party for the same service without consent of all parties.",
        ],
        takeaway: "When a reliability finding conflicts with schedule or cost pressure, the CRE's ethical obligation is to clearly document and communicate the risk — regardless of outcome.",
      },
      {
        id: "cre-1-7", title: "Supplier Reliability Assessments", duration: "12 min",
        summary: "Suppliers are a leading source of field failures. The CRE is responsible for establishing supplier reliability requirements and assessing supplier capability to meet them.",
        keyPoints: [
          "Supplier reliability assessments evaluate the supplier's processes, data, and track record for reliability.",
          "Key inputs: supplier FMEA review, component failure rate data, qualification test reports, FRACAS data.",
          "Approved supplier list (ASL): component selection should favour parts with verified MTBF data from credible sources.",
          "Parts derating: specifying components derated from their rated stress levels significantly improves reliability.",
          "Parts standardisation: reducing the number of unique part types reduces supplier risk and simplifies qualification.",
          "Long-term supply chain risk: component obsolescence and counterfeit parts are reliability threats.",
          "PPAP (Production Part Approval Process in automotive) and DCI (Design Control and Integration) are frameworks for supplier reliability qualification.",
        ],
        takeaway: "Require suppliers to provide qualification test data and failure rate data as part of the part approval process — not just dimensional inspection reports.",
      },
      {
        id: "cre-1-8", title: "Performance Monitoring", duration: "10 min",
        summary: "Reliability performance monitoring tracks key metrics over time to identify trends, validate reliability predictions, and trigger corrective actions when targets are missed.",
        keyPoints: [
          "Key reliability metrics: MTTF, MTBF, MTTR, availability, field failure rate (λ), warranty return rate (WRR).",
          "Rolling MTBF: computed over a sliding window (e.g., 90 days) to detect improvement or degradation trends.",
          "Warranty return rate (WRR): number of returns per 1000 units in service per month — a primary OEM KPI.",
          "Reliability scorecard: aggregates multiple metrics into a management dashboard.",
          "Alarm thresholds: pre-defined metric limits that trigger formal corrective action when exceeded.",
          "Performance monitoring feeds the FRACAS closed loop — field data validates or challenges design predictions.",
          "Leading vs. lagging indicators: failure rates are lagging; process compliance metrics (Cpk, DVT pass rates) are leading.",
        ],
        takeaway: "Define performance monitoring KPIs and alarm thresholds before product launch, not after the first batch of warranty claims arrives.",
      },
      {
        id: "cre-1-9", title: "Basic Reliability Terminology", duration: "18 min",
        summary: "The CRE exam tests precise knowledge of reliability terminology. Misusing terms like MTTF vs. MTBF or availability vs. reliability is a common exam mistake.",
        keyPoints: [
          "Reliability R(t): probability that an item performs its required function without failure for time t under stated conditions.",
          "MTTF (Mean Time To Failure): expected value of time-to-failure for non-repairable items. MTTF = ∫₀∞ R(t) dt.",
          "MTBF (Mean Time Between Failures): applies to repairable systems. MTBF = MTTF + MTTR for exponential failures.",
          "Failure rate λ(t): instantaneous rate of failure = f(t)/R(t) = –dR/dt / R(t). For exponential: λ = 1/MTTF (constant).",
          "Availability A = MTBF / (MTBF + MTTR). Steady-state inherent availability ignores logistics and admin time.",
          "Maintainability: probability that an item is restored to specified conditions within a given time using prescribed procedures.",
          "Mission reliability vs. basic reliability: mission reliability considers only mission-critical failures; basic reliability counts all failures.",
        ],
        takeaway: "Know the exact definitions. MTBF ≠ MTTF ≠ 1/λ unless the distribution is exponential. The exam exploits these confusions frequently.",
      },
      {
        id: "cre-1-10", title: "Drivers of Reliability Requirements & Targets", duration: "12 min",
        summary: "Reliability requirements flow from customer needs, regulatory mandates, competitive benchmarking, and physics-of-failure analysis. Understanding their sources is essential for setting achievable targets.",
        keyPoints: [
          "Customer requirements: explicit (contractual MTBF, warranty terms) and implicit (expected product life in use environment).",
          "Regulatory/safety requirements: MIL-HDBK-217, DO-178, IEC 60601, FDA 21 CFR Part 11 for medical devices.",
          "Competitive benchmarking: field data from competitors sets market expectations for product life.",
          "Physics of failure: material endurance limits, wear rates, and fatigue life constrain achievable reliability.",
          "Cost drivers: warranty cost models link target failure rate to warranty reserve and profitability.",
          "Design heritage: demonstrated reliability of predecessor products is the most credible starting point.",
          "Top-down allocation: system reliability target → subsystem → component requirements (equal allocation or AGREE method).",
        ],
        takeaway: "Always trace reliability targets back to a customer requirement or safety standard. Arbitrary MTBF targets without justification lead to under- or over-designed systems.",
      },
      {
        id: "cre-1-11", title: "Corrective & Preventive Action (CAPA)", duration: "14 min",
        summary: "CAPA is the formal closed-loop process for addressing failures and preventing their recurrence. It is required by ISO 9001, IATF 16949, AS9100, and FDA 21 CFR Part 820.",
        keyPoints: [
          "Corrective Action (CA): eliminates the cause of a detected non-conformity. Reactive.",
          "Preventive Action (PA): eliminates the cause of a potential non-conformity before it occurs. Proactive.",
          "CAPA process: identify → document → contain → analyse root cause → develop action → implement → verify effectiveness.",
          "Effectiveness verification is mandatory — a CAPA is not closed until recurrence is confirmed absent.",
          "CAPA data feeds back into FMEA, control plans, design standards, and training materials.",
          "Timeliness KPIs: critical issues require action within 24–48h; non-critical within agreed SLA.",
          "Regulatory risk: FDA 483 observations and warning letters frequently cite inadequate CAPA systems.",
        ],
        takeaway: "A CAPA without an effectiveness criterion is just a to-do list. Define how you will verify the fix worked before closing the record.",
      },
      {
        id: "cre-1-12", title: "Root Cause Analysis (RCA)", duration: "16 min",
        summary: "RCA is the systematic process of identifying the fundamental cause of a failure — not just the symptom. The CRE must know multiple RCA tools and when to apply each.",
        keyPoints: [
          "5 Whys: asks 'Why?' iteratively until the root cause is reached. Fast, simple, best for simple failures.",
          "Ishikawa (fishbone) diagram: maps causes across 6M categories — Machine, Method, Material, Man, Measurement, Mother Nature.",
          "Fault Tree Analysis (FTA): top-down logic model using AND/OR gates. Best for complex systems with multiple causal paths.",
          "Is/Is Not analysis: narrows the problem by contrasting what fails vs. what does not — highly effective for intermittent issues.",
          "Physical root cause: the material or mechanical cause (e.g., fatigue crack, contamination). Must be confirmed by evidence.",
          "Latent (systemic) root cause: the management or process gap that allowed the physical cause to exist (e.g., missing design checklist).",
          "Corrective action must address the latent cause — fixing only the physical cause allows recurrence from a different path.",
        ],
        takeaway: "Never accept 'human error' as a root cause. Always ask why the human error was possible — the answer is the latent cause that must be corrected.",
      },
      {
        id: "cre-1-13", title: "Product Lifecycle Engineering Stages", duration: "12 min",
        summary: "The product lifecycle defines the context and constraints for reliability engineering activities. Different tools and analyses are appropriate at each stage.",
        keyPoints: [
          "Concept: define reliability requirements, RPP, boundary diagrams, preliminary risk assessment.",
          "Design: DFMEA, FTA, RBD, stress-strength analysis, design reviews.",
          "Development: DVT, HALT, reliability growth testing, FRACAS initiation, design iteration.",
          "Qualification: formal testing to demonstrate reliability requirements met (MIL-PRF, DO-160, etc.).",
          "Production: PFMEA, process control (SPC, Cpk), burn-in/HASS, supplier control.",
          "Operations: field failure data collection, spare parts management, predictive maintenance.",
          "Disposal: failure data archive, lessons-learned, environmental disposition.",
        ],
        takeaway: "The CRE exam maps specific tools to specific lifecycle phases. Know which tool belongs where — FMEAs in design, HASS in production, FRACAS throughout.",
      },
      {
        id: "cre-1-14", title: "Economics of Maintainability & Availability", duration: "14 min",
        summary: "Maintainability and availability have direct economic consequences. The CRE must be able to quantify the cost of downtime and trade it against design and support costs.",
        keyPoints: [
          "Life Cycle Cost (LCC): total cost of ownership = acquisition + operations + maintenance + disposal.",
          "MTTR (Mean Time To Repair): affects availability. A = MTBF / (MTBF + MTTR).",
          "Improving MTTR (maintainability) often costs less than improving MTBF (reliability) for a given availability gain.",
          "Downtime cost = (revenue per hour) × (downtime hours) + labour + parts + goodwill/contractual penalties.",
          "Availability targets drive both reliability (MTBF) and maintainability (MTTR) requirements simultaneously.",
          "Design for Maintainability (DfM): accessibility, modularity, built-in test (BIT), standard fasteners.",
          "Spare parts strategy: based on MTBF, MTTR, and criticality — excess spares = wasted capital; too few = missed availability.",
        ],
        takeaway: "For high-availability systems (A > 0.999), improving MTTR by 50% is often cheaper and more effective than doubling MTBF.",
      },
      {
        id: "cre-1-15", title: "Cost of Poor Reliability", duration: "12 min",
        summary: "Poor reliability generates direct and indirect costs that far exceed the cost of reliability engineering investment. The CRE must quantify these costs to build the business case.",
        keyPoints: [
          "Direct costs: warranty claims, repair parts, field service labour, product recalls, liability settlements.",
          "Indirect costs: brand damage, customer defection, lost future revenue, regulatory penalties.",
          "Cost of poor quality (COPQ) = internal failures + external failures + appraisal + prevention. Reliability is a subset.",
          "Warranty reserve: OEMs typically reserve 1–5% of revenue for warranty — directly tied to MTBF predictions.",
          "Recall cost: automotive recalls average $500–$1,000 per unit. A 1M unit recall = $500M–$1B direct cost.",
          "Prevention cost is always less than failure cost: a $50K FMEA prevents a $5M warranty campaign.",
          "Reliability ROI = (warranty savings + liability reduction + brand value) / (reliability programme cost).",
        ],
        takeaway: "Use warranty data and recall history to build the business case for reliability investment. Hard numbers in dollars always outperform theoretical reliability arguments.",
      },
      {
        id: "cre-1-16", title: "Quality Triangle & Six Sigma", duration: "12 min",
        summary: "The quality triangle (cost-quality-schedule) and Six Sigma methodologies provide the management and improvement frameworks within which reliability engineering operates.",
        keyPoints: [
          "Quality triangle: cost, quality (reliability), and schedule are interdependent — you can optimise two at the expense of the third.",
          "Six Sigma: data-driven methodology to reduce variation to 3.4 defects per million opportunities (DPMO). σ level = quality level.",
          "DMAIC: Define, Measure, Analyse, Improve, Control — the Six Sigma improvement roadmap for existing processes.",
          "DMADV (DFSS): Define, Measure, Analyse, Design, Verify — for new product/process design.",
          "Process capability: Cp = (USL – LSL) / (6σ). Cpk = min[(USL–μ)/3σ, (μ–LSL)/3σ]. Cpk ≥ 1.33 is typically required.",
          "Reliability and Six Sigma: Six Sigma reduces manufacturing variation; reliability engineering ensures design adequacy over time.",
          "Design for Six Sigma (DFSS) integrates reliability tools (FMEA, RBD, ALT) into the Six Sigma design framework.",
        ],
        takeaway: "Six Sigma improves process quality at a point in time. Reliability engineering ensures that quality is maintained across the product's entire mission life.",
      },
      {
        id: "cre-1-17", title: "Systems Engineering & Integration", duration: "14 min",
        summary: "Reliability engineering is a key discipline within systems engineering. Understanding the systems engineering framework helps the CRE integrate reliability activities into programme workflows.",
        keyPoints: [
          "Systems engineering: interdisciplinary approach to enable successful realisation of complex systems — from concept to disposal.",
          "System requirements: reliability requirements (MTBF, R(t), availability) are system-level requirements alongside performance and cost.",
          "V-model: left side = decomposition (system → subsystem → component); right side = verification (component → subsystem → system).",
          "Interface management: system failures frequently occur at interfaces — boundaries between subsystems — not within them.",
          "Functional analysis: defines what the system must do. Failure of a function is the starting point for FTA and functional FMEA.",
          "MBSE (Model-Based Systems Engineering): digital models replace documents — reliability models can be embedded directly.",
          "System of systems: reliability of a system embedded in a larger system of systems requires analysis at both levels.",
        ],
        takeaway: "The CRE should be embedded in the systems engineering team from day one — not called in after the design is fixed. Late reliability analysis is a reliability programme plan failure.",
      },
      {
        id: "cre-1-18", title: "CRE Exam Overview & Study Strategy", duration: "10 min",
        summary: "Understanding the CRE exam structure, eligibility requirements, and study approach before beginning preparation maximises the probability of passing on the first attempt.",
        keyPoints: [
          "Exam format: 165 questions (150 scored + 15 unscored), 4.5 hours, open-book, computer-delivered.",
          "Eligibility: 8 years on-the-job experience, minimum 3 years in decision-making role. Degree waivers: Bachelor's = 4 years, Master's/PhD = 5 years.",
          "Scoring: Modified Angoff method — cut score varies by exam form difficulty. Scale score typically 550/750 to pass.",
          "Open-book strategy: tab and annotate your references before the exam. You will not have time to search during the exam.",
          "BoK weighting: Part I ~12%, Part II ~10%, Part III ~20%, Part IV ~28%, Part V ~30% (approximate).",
          "Study resources: ASQ CRE Handbook (Durivage), ReliaSoft Reliability Reference, MIL-HDBK-338, past exam questions.",
          "CRE is offered twice per year (typically March and September). Register 3–6 months in advance.",
        ],
        takeaway: "Weight your study time to the BoK section weights — Parts IV and V together account for ~58% of the exam. Don't over-invest in Part I at the expense of life data and testing.",
      },
    ],
  },
  {
    id: "cre-2",
    title: "Part II — Risk Management",
    subtitle: "FTA, FMEA, hazard analysis & risk mitigation",
    icon: ShieldAlert,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    level: "CRE Part II",
    duration: "1 h 45 min",
    description: "Covers risk identification (risk management techniques, types of risk), risk analysis tools (FTA, FMEA, common mode failure, hazard analysis, risk matrix, system safety), and risk mitigation strategies — as defined in ASQ CRE BoK §II.",
    toolHref: "/fmea",
    resources: [],
    lessons: [
      {
        id: "cre-2-1", title: "Risk Management Techniques", duration: "12 min",
        summary: "Risk management is a systematic process for identifying, analysing, evaluating, and mitigating risks throughout the product lifecycle. The CRE must know the principal techniques and their applications.",
        keyPoints: [
          "Risk = Probability of occurrence × Severity of consequence. Risk management reduces one or both factors.",
          "Proactive techniques (design phase): FMEA, FTA, hazard analysis, reliability allocation, design reviews.",
          "Reactive techniques (post-failure): FRACAS, 8D problem solving, root cause analysis, CAPA.",
          "Predictive techniques: accelerated life testing, degradation modelling, condition monitoring.",
          "Risk register: documents identified risks, their probability, severity, and assigned mitigation owner.",
          "Residual risk: risk remaining after mitigation. Must be accepted by appropriate level of management.",
          "ISO 31000 provides the international framework for risk management processes and principles.",
        ],
        takeaway: "Risk management is not a one-time activity — it is a continuous loop of identification, analysis, mitigation, and monitoring across the full product lifecycle.",
      },
      {
        id: "cre-2-2", title: "Types of Risk", duration: "10 min",
        summary: "Different types of risk require different analysis approaches. The CRE must classify risk correctly to select the appropriate management tool.",
        keyPoints: [
          "Technical risk: risk that the design will not meet performance or reliability requirements.",
          "Schedule risk: risk that programme delays will compromise testing completeness or corrective action effectiveness.",
          "Cost risk: risk that reliability programme spending will exceed budget or that failures will drive unexpected cost.",
          "Safety risk: risk of injury, death, or environmental harm — always addressed as highest priority.",
          "Supply chain risk: component obsolescence, counterfeit parts, single-source suppliers.",
          "Operational risk: risk arising from human factors, maintenance errors, or use outside design intent.",
          "Acceptable risk is organisation- and application-specific — defined in the risk matrix and accepted at an appropriate authority level.",
        ],
        takeaway: "Safety risk is non-negotiable — it must be reduced regardless of cost. All other risk types are subject to cost-benefit trade-offs.",
      },
      {
        id: "cre-2-3", title: "Fault Tree Analysis (FTA)", duration: "18 min",
        summary: "FTA is a top-down, deductive logic model that traces from a defined top-level failure event to its basic causes using Boolean logic gates. It is particularly suited to complex systems with multiple failure paths.",
        keyPoints: [
          "Top event: the system-level failure or hazard being analysed (e.g., 'Engine fails to start').",
          "Gates: AND gate (all inputs must fail for output to fail), OR gate (any input failure causes output failure).",
          "Basic events: component-level failures with known probability. Undeveloped events: not further analysed.",
          "Minimal cut sets: smallest combinations of basic events whose simultaneous occurrence causes the top event. Single-event cut sets are single points of failure.",
          "Top event probability: AND gate reduces probability (P₁ × P₂); OR gate increases it (1 – (1–P₁)(1–P₂)).",
          "Qualitative FTA: identifies failure paths and single points of failure. Quantitative FTA: computes top event probability.",
          "FTA is complementary to FMEA: FTA is top-down (what causes this system failure?); FMEA is bottom-up (what does this component failure cause?).",
        ],
        takeaway: "Any single-event minimal cut set is a single point of failure requiring elimination or mitigation. This is the most critical output of a qualitative FTA.",
      },
      {
        id: "cre-2-4", title: "Failure Mode & Effects Analysis (FMEA)", duration: "18 min",
        summary: "FMEA is the primary bottom-up risk analysis tool in the CRE's toolkit. The exam tests both the process and the specific rating criteria for Severity, Occurrence, and Detection.",
        keyPoints: [
          "FMEA is inductive (bottom-up): for each component failure mode, what is the effect on the system?",
          "RPN = Severity × Occurrence × Detection. Range 1–1000. Higher = higher priority.",
          "Severity: impact on customer. Occurrence: likelihood of cause. Detection: ability to detect before customer impact.",
          "AIAG-VDA 2019 introduced Action Priority (AP = High/Medium/Low), which better handles high-severity items than RPN alone.",
          "DFMEA: design-related failure modes and controls. PFMEA: manufacturing process failure modes and controls.",
          "FMECA adds criticality analysis (MIL-STD-1629A): Criticality = failure rate × failure mode ratio × conditional probability × mission duration.",
          "FMEA must be updated when design or process changes occur — it is a living document, not a one-time deliverable.",
        ],
        takeaway: "All S=9/10 failure modes require action regardless of RPN. The Action Priority system in AIAG-VDA 2019 was specifically designed to prevent high-severity failures from being buried under low-RPN reasoning.",
      },
      {
        id: "cre-2-5", title: "Common Mode Failure Analysis", duration: "12 min",
        summary: "Common mode (or common cause) failures are failures of multiple redundant elements due to a single shared root cause. They are the most dangerous threat to redundant system reliability.",
        keyPoints: [
          "Definition: a single event that simultaneously causes multiple independent channels to fail — invalidating redundancy assumptions.",
          "Examples: software bug in redundant processors, corrosion from shared environment, shared power supply failure.",
          "β (beta) factor model: P_CCF = β × P_single. β is the fraction of total failure rate attributable to common cause.",
          "Typical β values: 0.01–0.10 for well-designed redundant systems; higher for poorly separated channels.",
          "IEC 61508 and IEC 61511 require systematic analysis of common cause failures for safety-instrumented systems.",
          "Mitigation: physical separation, diversity (different designs/technologies), functional independence, EMI shielding.",
          "Common mode failure analysis is a required step before claiming credit for redundancy in a safety argument.",
        ],
        takeaway: "Never trust redundancy without analysing common cause failures. Two redundant channels sharing a power supply, software base, or physical location may provide less protection than assumed.",
      },
      {
        id: "cre-2-6", title: "Hazard Analysis", duration: "12 min",
        summary: "Hazard analysis identifies conditions or events that could lead to harm. It is the starting point for safety-critical system design and a mandatory input to system safety programmes.",
        keyPoints: [
          "Hazard: condition with the potential for injury, death, environmental damage, or property loss.",
          "Preliminary Hazard Analysis (PHA): performed early in design to identify hazards and severity before detailed design begins.",
          "Hazard and Operability Study (HAZOP): structured 'guide word' technique for process systems (What-if/What-if-not).",
          "FMEA vs. hazard analysis: FMEA identifies failure modes; hazard analysis identifies hazardous states (including misuse).",
          "System hazard analysis: considers interactions between subsystems that individually are safe but are hazardous in combination.",
          "Operating & Support Hazard Analysis (O&SHA): examines hazards during maintenance, transportation, and disposal.",
          "MIL-STD-882E severity categories: Catastrophic (death/major damage), Critical, Marginal, Negligible.",
        ],
        takeaway: "Hazard analysis must be performed by a cross-functional team — operators, maintainers, and designers all see different hazardous scenarios that others miss.",
      },
      {
        id: "cre-2-7", title: "Risk Matrix", duration: "10 min",
        summary: "The risk matrix (or risk acceptance matrix) maps probability and severity of identified risks into risk levels that determine the required response and acceptance authority.",
        keyPoints: [
          "Risk matrix axes: Severity (consequence) on one axis, Probability (likelihood) on the other.",
          "Typical severity categories: Catastrophic, Critical, Marginal, Negligible (4-level). Some matrices use 5 levels.",
          "Typical probability categories: Frequent, Probable, Occasional, Remote, Improbable, Incredible (6-level per MIL-STD-882E).",
          "Risk acceptance zones: unacceptable (red), ALARP — as low as reasonably practicable (yellow), acceptable (green).",
          "ALARP principle: risk must be reduced to ALARP regardless of whether it is in the acceptable zone.",
          "Risk matrix outputs feed into FMEA (as hazard severity inputs), FTA (as top-event probability targets), and design requirements.",
          "Quantitative risk matrices: assign probability values to each cell — enables comparison of different hazard scenarios.",
        ],
        takeaway: "ALARP is not the same as 'acceptable'. Even risks in the green zone must be reduced further if it is reasonably practicable to do so.",
      },
      {
        id: "cre-2-8", title: "System Safety", duration: "14 min",
        summary: "System safety is a formal engineering discipline that applies risk analysis methods to ensure hazards are identified and mitigated to an acceptable level throughout the system lifecycle.",
        keyPoints: [
          "MIL-STD-882E: the definitive US standard for system safety programme requirements.",
          "Safety integrity levels (SIL): IEC 61508 defines SIL 1–4. SIL 4 requires PFD < 10⁻⁵ — nuclear and aerospace applications.",
          "ASIL (Automotive Safety Integrity Level): ISO 26262. ASIL A–D. ASIL D requires the most rigorous analysis and architecture.",
          "Fault tolerance: SIL 3/4 and ASIL C/D typically require hardware fault tolerance of 1 (two independent channels needed).",
          "Safety case: a structured argument, supported by evidence, that a system is safe for a specific use in a specific context.",
          "Functional safety vs. physical safety: functional safety addresses failures of control systems; physical safety addresses mechanical/chemical hazards.",
          "System safety is a lifecycle discipline — the safety case must be updated at each programme phase and maintained through operations.",
        ],
        takeaway: "A safety case is not complete at product launch. It must be updated with field evidence and re-evaluated whenever the system is modified or used in a new context.",
      },
      {
        id: "cre-2-9", title: "Risk Mitigation Strategies", duration: "10 min",
        summary: "Risk mitigation reduces the probability or severity of identified risks. The CRE must know the hierarchy of mitigation strategies and their relative effectiveness.",
        keyPoints: [
          "Elimination: design out the hazard entirely. Most effective. Example: remove flammable material from design.",
          "Substitution: replace hazardous element with a less hazardous alternative.",
          "Engineering controls: interlocks, redundancy, safety valves, guards. Preferred over administrative controls.",
          "Warning systems: alarms, indicators, automatic shutdown — reduce exposure time but do not eliminate the hazard.",
          "Administrative controls: procedures, training, PPE. Least reliable — depend on human compliance.",
          "Mitigation hierarchy (best to worst): eliminate > substitute > engineer > warn > administrate > PPE.",
          "Residual risk documentation: all accepted residual risk must be formally documented and accepted at an appropriate authority level.",
        ],
        takeaway: "Always apply the highest feasible level of the mitigation hierarchy first. Adding a warning label to a design with a known hazard is not an acceptable primary mitigation strategy.",
      },
    ],
  },
  {
    id: "cre-3",
    title: "Part III — Probability & Statistics",
    subtitle: "Distributions, data analysis & statistical inference",
    icon: BarChart3,
    color: "text-slate-600 bg-slate-50 dark:bg-slate-800/40",
    level: "CRE Part III",
    duration: "2 h 40 min",
    description: "Covers probability fundamentals, reliability distributions (Weibull, Lognormal, Exponential, Normal), statistical inference (confidence intervals, hypothesis tests), sampling plans, SPC, process capability, failure data analysis, and FRACAS — as defined in ASQ CRE BoK §III.",
    toolHref: "/life-data",
    resources: [],
    lessons: [
      {
        id: "cre-3-1", title: "Basic Statistics Review", duration: "14 min",
        summary: "A solid foundation in descriptive and inferential statistics is essential for the CRE exam. Approximately 20% of exam questions involve statistical calculation.",
        keyPoints: [
          "Measures of central tendency: mean (μ), median, mode. Mean is most affected by outliers.",
          "Measures of dispersion: variance σ² = Σ(xᵢ–μ)²/N, standard deviation σ = √σ², range, IQR.",
          "Normal distribution: 68.27% within ±1σ, 95.45% within ±2σ, 99.73% within ±3σ.",
          "Standard normal: Z = (X–μ)/σ. Z-table gives cumulative probability P(X ≤ x).",
          "Sample statistics: x̄ (sample mean), s (sample std dev), n (sample size). s = √[Σ(xᵢ–x̄)²/(n–1)].",
          "Central Limit Theorem: sample mean x̄ is approximately normally distributed for large n regardless of population distribution.",
          "CRE exam: bring a statistics reference and a calculator with ln, Γ, and χ² functions.",
        ],
        takeaway: "Know how to use a Z-table, t-table, χ²-table, and F-table under open-book conditions. Practice locating the right table quickly — exam time is limited.",
      },
      {
        id: "cre-3-2", title: "Basic Probability Concepts", duration: "12 min",
        summary: "Reliability analysis is built on probability theory. The CRE must be comfortable with conditional probability, independence, and the laws of probability.",
        keyPoints: [
          "Addition rule: P(A∪B) = P(A) + P(B) – P(A∩B). If mutually exclusive: P(A∪B) = P(A) + P(B).",
          "Multiplication rule: P(A∩B) = P(A) × P(B|A). If independent: P(A∩B) = P(A) × P(B).",
          "Conditional probability: P(A|B) = P(A∩B)/P(B). Bayes' theorem: P(A|B) = P(B|A)P(A)/P(B).",
          "Series system: R_sys = P(all work) = ∏Rᵢ (if independent).",
          "Parallel system: R_sys = 1 – P(all fail) = 1 – ∏(1–Rᵢ).",
          "k-of-n system: R_sys = Σᵢ₌ₖⁿ C(n,i) Rⁱ (1–R)^(n–i) (binomial, for identical components).",
          "Independence assumption: most reliability models assume statistically independent failures. This must be validated.",
        ],
        takeaway: "Master the series and parallel reliability formulas — they appear in nearly every CRE exam in some form, from straightforward system calculations to complex RBD problems.",
      },
      {
        id: "cre-3-3", title: "Probability Distributions in Reliability", duration: "18 min",
        summary: "Different failure mechanisms follow different distributions. Selecting the correct distribution is the most critical step in life data analysis — and the most heavily tested area of Part III.",
        keyPoints: [
          "Exponential: f(t) = λe^(–λt), R(t) = e^(–λt). Constant failure rate. Memoryless. Parameter: λ (or η = 1/λ).",
          "Weibull 2-parameter: f(t) = (β/η)(t/η)^(β–1)exp[–(t/η)^β]. Most versatile. β<1 IFR→DFR, β=1 exponential, β>1 wear-out.",
          "Lognormal: ln(T) ~ N(μ,σ²). Appropriate for fatigue, corrosion, crack growth. Right-skewed, long tail.",
          "Normal: symmetric, appropriate for wear-out with well-defined mean life. CDF uses Z-table.",
          "Gamma: generalises exponential. Used for time to k-th failure (Erlang distribution).",
          "Binomial: discrete distribution for pass/fail tests. P(x failures in n trials) = C(n,x) pˣ(1–p)^(n–x).",
          "Poisson: discrete, for rare events. P(x events) = e^(–λ) λˣ/x!. Used for warranty claims per unit per year.",
        ],
        takeaway: "Know the CDF and reliability function for each distribution. The exam gives you the formula sheet — practise applying the formulas to numerical problems, not memorising derivations.",
      },
      {
        id: "cre-3-4", title: "Probability Functions: PDF, CDF, Hazard Rate", duration: "14 min",
        summary: "The four key probability functions — f(t), F(t), R(t), and h(t) — are interrelated. The CRE must be able to derive one from another and interpret each physically.",
        keyPoints: [
          "PDF f(t): density of failures at time t. Not a probability — probability requires integration. ∫₀∞ f(t) dt = 1.",
          "CDF F(t) = ∫₀ᵗ f(u) du = P(T ≤ t) = 1 – R(t). Probability of failure before time t.",
          "Reliability R(t) = 1 – F(t) = P(T > t). Probability of survival to time t.",
          "Hazard rate h(t) = f(t)/R(t) = –d[ln R(t)]/dt. Instantaneous failure rate given survival to time t.",
          "Cumulative hazard H(t) = ∫₀ᵗ h(u) du = –ln R(t). R(t) = exp[–H(t)].",
          "MTTF = ∫₀∞ R(t) dt = ∫₀∞ t f(t) dt.",
          "Bathtub curve: h(t) decreasing (infant mortality) → constant (useful life) → increasing (wear-out).",
        ],
        takeaway: "Given any one of f(t), F(t), R(t), or h(t) for a distribution, you must be able to derive the others. This type of conversion is tested directly on the CRE exam.",
      },
      {
        id: "cre-3-5", title: "Sampling Plans for Reliability Testing", duration: "14 min",
        summary: "Sampling plans define how many units to test and how many failures are acceptable to make a reliability decision with a specified confidence level.",
        keyPoints: [
          "Attributes sampling (accept/reject): based on number of failures. C=0 plans require zero failures.",
          "Reliability demonstration: confirm R ≥ R₀ at confidence C. Sample size n = ln(1–C) / ln(R₀) for C=0 plan.",
          "Example: demonstrate R=0.9 at 90% confidence with zero failures → n = ln(0.1)/ln(0.9) ≈ 22 units.",
          "Sequential sampling: test one unit at a time, accept/reject at each step using cumulative evidence.",
          "Time-terminated vs. failure-terminated tests: time-terminated tests are more common (test n units for T hours).",
          "MIL-HDBK-781: standard for reliability test plans for military systems.",
          "Binomial and chi-squared distributions are used to compute confidence bounds on reliability estimates from test data.",
        ],
        takeaway: "For C=0 demonstration plans, memorise n = ln(1–C)/ln(R₀). This formula is frequently used in CRE exam problems.",
      },
      {
        id: "cre-3-6", title: "Statistical Process Control & Process Capability", duration: "14 min",
        summary: "SPC and process capability studies connect manufacturing variation to product reliability. The CRE must understand both concepts and their reliability implications.",
        keyPoints: [
          "Control charts: monitor process mean (X̄-chart) and variation (R or S chart) over time. Control limits ≠ specification limits.",
          "Control limits: UCL = μ + 3σ/√n, LCL = μ – 3σ/√n. Points outside limits signal a special cause.",
          "Western Electric rules: additional rules for detecting non-random patterns within control limits.",
          "Process capability Cp = (USL – LSL) / (6σ). Assumes process is centred. Cp ≥ 1.33 means ≤ 64 ppm defective.",
          "Cpk = min[(USL–μ)/3σ, (μ–LSL)/3σ]. Accounts for process centering. Cpk < Cp when process is off-centre.",
          "Reliability implication: a process with Cpk < 1.33 produces parts with parameter distributions wide enough to create reliability risk at temperature extremes.",
          "Gage R&R (MSA): measurement system variation must be < 10% of spec range for reliable SPC data.",
        ],
        takeaway: "A Cpk = 1.00 allows approximately 2,700 ppm defective (normal distribution). For safety-critical parameters, require Cpk ≥ 1.67 (19 ppm) minimum.",
      },
      {
        id: "cre-3-7", title: "Confidence & Tolerance Intervals", duration: "12 min",
        summary: "Confidence and tolerance intervals quantify statistical uncertainty in reliability estimates. Distinguishing between the two types is a common source of CRE exam errors.",
        keyPoints: [
          "Confidence interval (CI): bounds on a population parameter (e.g., MTTF, Weibull β). 90% CI means the interval captures the true parameter 90% of the time in repeated experiments.",
          "One-sided lower confidence bound on R(t): the key value for reliability demonstration. R ≥ lower bound with stated confidence.",
          "Chi-squared CI for exponential MTTF: MTTF_lower = 2nT / χ²_(α, 2r+2) where r = failures, T = total unit-hours.",
          "Tolerance interval: bounds that contain at least proportion p of the population with confidence γ. Example: 95/95 bound.",
          "Tolerance interval ≠ confidence interval: CI bounds a parameter; tolerance interval bounds future observations.",
          "Larger sample → narrower intervals. Doubling n reduces interval width by √2.",
          "CRE exam: know how to look up χ² and t critical values from tables provided in exam reference.",
        ],
        takeaway: "When a contract requires 'R ≥ 0.9 at 90% confidence', it requires the one-sided lower confidence bound — not the point estimate. Always quote confidence bounds with reliability estimates.",
      },
      {
        id: "cre-3-8", title: "Sources & Types of Reliability Data", duration: "10 min",
        summary: "Reliability analysis is only as good as its data. The CRE must know how to classify, collect, and critically evaluate reliability data from various sources.",
        keyPoints: [
          "Complete data: every unit tested to failure. Rarely available for high-reliability items.",
          "Censored (suspended) data: Right-censored — unit removed before failure (most common). Left-censored — failure known to have occurred before observation. Interval-censored — failure occurred within a time interval.",
          "Attribute data: pass/fail. Variable data: continuous measurements (time to failure, strength).",
          "Data sources: in-house test data, field warranty data, supplier data, published failure rate handbooks (MIL-HDBK-217, OREDA, RAC).",
          "Handbook data caution: MIL-HDBK-217 predictions are widely known to be pessimistic for modern components — use for comparison, not absolute prediction.",
          "Operational data: most realistic but often incomplete. Failure mode identification may be poor.",
          "Physics of failure data: laboratory coupon tests, accelerated aging — provides mechanism-specific failure rates.",
        ],
        takeaway: "Field warranty data is the most valuable source of reliability data but requires careful correction for reporting lag, unreported failures, and exposure time calculation.",
      },
      {
        id: "cre-3-9", title: "Data Collection Methods", duration: "10 min",
        summary: "Systematic data collection is essential for valid reliability analysis. The CRE must design data collection systems that capture the right information at the right time.",
        keyPoints: [
          "Define data requirements before testing begins — what failure modes, operating conditions, and metrics need to be captured.",
          "Test data: automated data loggers capture high-frequency data more accurately than manual logging.",
          "Field data: warranty management systems, dealer or service technician reports, call centre records.",
          "Suspension data: record removal time for all units, not just failures — missing suspensions bias the failure rate upward.",
          "Failure mode identification: every failure must be confirmed by teardown/lab analysis — 'could not duplicate' (NFF/NTF) is not a root cause.",
          "Data integrity: time in service and operating conditions must be recorded accurately. Calendar time ≠ operating time.",
          "No fault found (NFF): typically 10–30% of returned products — systematic tracking prevents warranty fraud and identifies intermittent issues.",
        ],
        takeaway: "Design data collection as part of the test plan, not as an afterthought. Retroactively trying to reconstruct missing operating hours or failure modes always results in bias.",
      },
      {
        id: "cre-3-10", title: "Data Summary & Failure Analysis Methods", duration: "14 min",
        summary: "Once reliability data is collected, it must be summarised, visualised, and analysed. The CRE must know the standard tools for each step.",
        keyPoints: [
          "Probability plot: plots empirical CDF on distribution-specific paper. A straight line confirms the distribution assumption.",
          "Median rank: F_i ≈ (i–0.3)/(n+0.4) for complete data. Kaplan-Meier estimator handles censored data.",
          "Weibull plot: log-log axes. Slope = β. x-intercept at 63.2% line = η.",
          "Pareto analysis: rank failure modes by frequency × cost. Focus corrective action on the vital few (80/20 rule).",
          "Failure mode tabulation: count failures by mode, location, and operating time bracket — enables trend analysis.",
          "Hazard plot: empirical hazard rate h(t) plotted vs. time. Increasing h(t) confirms wear-out mechanism.",
          "Maximum Likelihood Estimation (MLE): preferred method for parameter fitting — handles censored data correctly.",
        ],
        takeaway: "Always plot data before fitting a distribution. Outliers, bimodal patterns, and mixed populations are visible on a probability plot but masked in summary statistics.",
      },
      {
        id: "cre-3-11", title: "FRACAS — Failure Reporting System", duration: "12 min",
        summary: "FRACAS is the data management backbone of a reliability programme. It captures failures, drives root cause analysis, and tracks corrective actions to closure.",
        keyPoints: [
          "FRACAS = Failure Reporting, Analysis, and Corrective Action System. Required by MIL-HDBK-785B and most quality standards.",
          "Closed-loop: a FRACAS is only effective if the corrective action effectiveness is verified and the loop is closed.",
          "Failure report elements: date, system/part, failure description, operating conditions, failure mode, root cause, corrective action, verification.",
          "FRACAS feeds: reliability growth models (Crow-AMSAA), FMEA updates, spare parts decisions, design guidelines.",
          "Mean time to close (MTTC): key KPI. Long MTTC means slow learning and continued field failures.",
          "NFF (No Fault Found) tracking: systematic NFF analysis reveals intermittent failures, field misdiagnosis, or measurement system issues.",
          "FRACAS must be culturally supported — organisations that punish failure reporting destroy the system's effectiveness.",
        ],
        takeaway: "FRACAS is the most important single reliability programme element. Without systematic failure capture and correction, every reliability analysis is working with incomplete data.",
      },
      {
        id: "cre-3-12", title: "Hypothesis Testing for Reliability", duration: "14 min",
        summary: "Hypothesis testing provides a statistical framework for making decisions about reliability based on test data. The CRE must know the key tests and when to apply each.",
        keyPoints: [
          "Null hypothesis H₀: no effect or difference (e.g., H₀: MTTF₁ = MTTF₂). Alternative H₁: there is a difference.",
          "Type I error (α): reject H₀ when true (false alarm). Significance level α = P(Type I error). Typically 0.05.",
          "Type II error (β): fail to reject H₀ when false (miss). Power = 1–β = probability of correctly detecting a real difference.",
          "t-test: compare means of two groups. F-test: compare variances. χ²-test: goodness of fit or contingency tables.",
          "Likelihood ratio test: compare fit of two competing distribution models to the same dataset.",
          "Anderson-Darling and Kolmogorov-Smirnov tests: goodness-of-fit tests for distribution selection.",
          "Sample size determination: n depends on desired α, power (1–β), and minimum detectable effect size.",
        ],
        takeaway: "Statistical significance does not mean practical significance. A statistically significant difference in MTTF may be too small to matter. Always report effect size alongside p-values.",
      },
      {
        id: "cre-3-13", title: "Regression & Correlation in Reliability", duration: "10 min",
        summary: "Regression and correlation analysis identify relationships between variables, enabling reliability prediction from stress levels, material properties, or manufacturing parameters.",
        keyPoints: [
          "Linear regression: y = β₀ + β₁x + ε. Least-squares fit minimises Σε². R² measures proportion of variance explained.",
          "Rank regression (RRX/RRY) in Weibull: fits a line to the probability plot. Not the same as OLS regression.",
          "Correlation coefficient r: –1 ≤ r ≤ 1. |r| close to 1 = strong linear relationship. r ≈ 0 = no linear relationship.",
          "Correlation ≠ causation: a strong r does not prove a causal relationship.",
          "Accelerated life model regression: ln(life) = a + b×(1/T) for Arrhenius model. Slope b = Ea/k.",
          "Residual analysis: plot residuals vs. fitted values to check linearity, constant variance, and normality assumptions.",
          "CRE exam: rank regression is tested in the context of Weibull probability plots — know how to compute median ranks and plot points.",
        ],
        takeaway: "Always validate regression assumptions with residual plots before using the model for prediction. Regression outside the range of the data (extrapolation) carries high uncertainty.",
      },
    ],
  },
  {
    id: "cre-4",
    title: "Part IV — Reliability Testing & Modeling",
    subtitle: "ALT, HALT, RBD, prediction & physics of failure",
    icon: FlaskConical,
    color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40",
    level: "CRE Part IV",
    duration: "3 h 05 min",
    description: "Covers reliability test planning, accelerated life testing (ALT), HALT/HASS, qualification and demonstration testing, degradation testing, reliability block diagrams, physics-of-failure models, reliability prediction methods, and design prototyping — as defined in ASQ CRE BoK §IV.",
    toolHref: "/rbd",
    resources: [],
    lessons: [
      {
        id: "cre-4-1", title: "Reliability Test Strategies", duration: "14 min",
        summary: "A reliability test strategy defines the types of tests, sequence, sample sizes, and decision criteria to efficiently validate product reliability within programme cost and schedule.",
        keyPoints: [
          "Test objectives: demonstrate reliability target, characterise failure mode, find design margin, screen manufacturing defects.",
          "Test-analyse-fix (TAF): iterative design improvement cycle driven by test failures — the basis of reliability growth testing.",
          "Test levels: component, subsystem, system, vehicle/platform. Failures found at lower levels are cheaper to fix.",
          "Test types hierarchy: unit → bench → environmental → reliability growth → qualification → acceptance.",
          "Sample size trade-off: larger n → narrower confidence intervals but higher test cost. Use statistical tables to determine n.",
          "Test duration trade-off: longer test → more wear-out failures detected but higher programme schedule risk.",
          "DVP&R (Design Verification Plan & Report): structured document listing all tests, acceptance criteria, and results. Common in automotive (IATF 16949).",
        ],
        takeaway: "Write the test plan before starting design, not after. Test objectives drive design decisions — if you don't know what you need to test, you don't know what you need to design.",
      },
      {
        id: "cre-4-2", title: "Environmental & Use Condition Factors", duration: "12 min",
        summary: "Reliability tests must replicate the actual operational environment. Failing to account for environmental stressors is the leading cause of field failures not seen in laboratory tests.",
        keyPoints: [
          "Environmental stressors: temperature, humidity, vibration, shock, EMI, UV, corrosive atmosphere, pressure.",
          "Thermal cycling (ΔT and ramp rate) is the primary driver of solder joint fatigue in electronics (Coffin-Manson model).",
          "Use profile: defines the distribution of operating conditions across the product's mission. Inputs to ALT design.",
          "Composite environment: real products experience simultaneous stressors. Combined environments (e.g., temp + vibe) can reveal failure modes not seen from each stressor individually.",
          "Test standards: MIL-STD-810 (environmental), IEC 60068 (electronic components), ASTM (materials), DO-160 (avionics).",
          "Latent defects are activated by environmental stress — HALT and ESS exploit this to precipitate hidden defects.",
          "Customer use variability: not all customers use products the same way. Use profile must cover the P90–P99 user.",
        ],
        takeaway: "Test to the worst-case customer use profile, not the typical use profile. The customer who generates most warranty claims uses the product at extreme conditions, not typical conditions.",
      },
      {
        id: "cre-4-3", title: "Failure Consequence & Failure Criteria", duration: "10 min",
        summary: "Before testing, the CRE must define exactly what constitutes a test failure and how to classify failure consequences. Ambiguous failure criteria make test results unusable.",
        keyPoints: [
          "Failure criterion: the specific parameter value or functional state that defines a failure. Must be defined before testing begins.",
          "Hard failure: complete loss of function. Soft failure: degraded performance outside specification.",
          "Failure consequence classification: safety-critical, mission-critical, operational, non-operational.",
          "Scoring rules: which failures count against the reliability demonstration? Typically, only relevant failures count.",
          "Non-relevant failures: failures of test equipment, test-induced failures, pre-existing damage. Must be documented and justified.",
          "Failure mode delineation: different failure modes may have different relevance criteria in a multi-stress ALT.",
          "Test escape: a failure mode not detected during testing that appears in the field — typically due to incomplete failure criteria definition.",
        ],
        takeaway: "Write failure criteria with enough specificity that two independent engineers viewing the same test result would make the same pass/fail decision.",
      },
      {
        id: "cre-4-4", title: "Test Environment & Facilities", duration: "10 min",
        summary: "The test environment must faithfully reproduce field stresses. Environmental test chambers, vibration tables, and data acquisition systems must be properly calibrated and qualified.",
        keyPoints: [
          "Environmental chambers: temperature/humidity chambers (–70°C to +180°C typical), thermal shock chambers (DELTA-T > 100°C).",
          "Vibration: electrodynamic shakers (sine, random, combined) per MIL-STD-810/IEC 60068-2-6.",
          "HALT chambers: combined pneumatic vibration + rapid thermal cycling (–100°C to +200°C). Unique capability.",
          "Calibration: all measurement equipment must be calibrated to traceable standards. Out-of-calibration instruments invalidate test data.",
          "Test fixturing: must not introduce artificial stress concentrations or dampen stresses that products experience in the field.",
          "Data acquisition: sample rate must be sufficient to capture transient events. Anti-aliasing filters required for high-frequency data.",
          "Test facility qualification: repeatability of environmental conditions must be verified. Chamber uniformity surveys are mandatory.",
        ],
        takeaway: "Test equipment calibration and fixture design are as important as the test plan itself. Invalid test equipment produces invalid reliability data — and gives false confidence.",
      },
      {
        id: "cre-4-5", title: "Accelerated Life Testing (ALT)", duration: "20 min",
        summary: "ALT applies elevated stress levels to compress product life and observe failures in a feasible test duration. The key challenge is choosing the right acceleration model and validating that the field failure mechanism is reproduced.",
        keyPoints: [
          "Acceleration models: Arrhenius (temperature), Inverse Power Law (voltage/stress), Eyring (combined temp + another stress), Coffin-Manson (thermal cycling).",
          "Arrhenius AF = exp[Ea/k (1/T_use – 1/T_stress)]. Ea = activation energy (eV). k = Boltzmann's constant = 8.617×10⁻⁵ eV/K.",
          "Typical Ea: 0.3–0.5 eV for surface contamination, 0.6–0.8 eV for most semiconductors, 1.0–1.2 eV for oxide breakdown.",
          "Inverse Power Law AF = (S_stress/S_use)ⁿ. Used for voltage, load, current. n is material/mechanism-specific.",
          "ALT validity check: confirm same failure mechanism in accelerated test and field. Different mechanism → AF is meaningless.",
          "ALT sample size: determined by acceleration factor, target reliability, confidence level, and allowable test duration.",
          "Step-stress ALT: increase stress in steps to find failures faster. More complex analysis — use only with validated step-stress models.",
        ],
        takeaway: "Never use an ALT result to claim field reliability unless the failure mechanism in the accelerated test matches the expected field failure mechanism. Mechanism validation is non-negotiable.",
      },
      {
        id: "cre-4-6", title: "HALT & HASS", duration: "14 min",
        summary: "HALT finds design margin by stressing beyond specification limits. HASS screens production units to precipitate latent defects without inducing wearout. Both are complementary to, not replacements for, ALT.",
        keyPoints: [
          "HALT (Highly Accelerated Life Test): applied during design to find failure modes and improve design robustness. Not a quantitative reliability demonstration.",
          "HALT stresses: thermal step stress (up/down), vibration step stress, combined thermal + vibration, power cycling.",
          "Operating limit (OL): highest stress level at which product still functions. Destruct limit (DL): stress level causing permanent damage.",
          "Design margin = (DL – spec limit). Goal is to maximise margin. HALT narrows the gap between OL and DL.",
          "HASS (Highly Accelerated Stress Screen): production screen applied to every unit. Stress level is between OL and DL — induces latent defect failure without wearing out good units.",
          "HASS validation: a HASS screen is valid only if it does not consume significant life from a healthy population unit.",
          "ESS (Environmental Stress Screening): less aggressive than HASS. Typically temperature cycling ± random vibration on 100% of production.",
        ],
        takeaway: "HALT is the single most cost-effective reliability improvement activity you can do during design. Every failure found in HALT costs $1 to fix; the same failure in the field costs $1,000 or more.",
      },
      {
        id: "cre-4-7", title: "Qualification & Demonstration Testing", duration: "16 min",
        summary: "Qualification testing verifies that a design meets its requirements. Reliability demonstration testing statistically proves that a reliability target is achieved. Both require rigorous planning.",
        keyPoints: [
          "Qualification test: pass/fail test conducted under specified environmental conditions. One failure = redesign required.",
          "Reliability demonstration: statistical test designed to demonstrate R ≥ R₀ at confidence C with a specified sample size and duration.",
          "C=0 demonstration plan: n = ln(1–C)/ln(R₀). Example: demonstrate R=0.95 at 90% confidence → n = ln(0.1)/ln(0.95) = 44 units to test failure-free.",
          "Success run: time-terminated test with zero failures. Accepted failure hypothesis uses chi-squared distribution.",
          "MTTF lower bound (exponential, r=0): MTTF_L = 2T_total / χ²_(1–α, 2) where T_total = total unit-hours.",
          "Sequential test: allows early termination on accept or reject. More efficient than fixed-n but requires sequential probability ratio test (SPRT) planning.",
          "MIL-HDBK-781A: standard test plans for military reliability demonstration including sequential and fixed-time plans.",
        ],
        takeaway: "Before committing to a demonstration test, compute the required sample size and duration. Discovering mid-test that the plan is infeasible wastes programme time and money.",
      },
      {
        id: "cre-4-8", title: "Degradation & Wear-to-Failure Testing", duration: "12 min",
        summary: "Degradation testing monitors a performance parameter over time to predict time-to-failure without waiting for actual failure. It is especially valuable for high-reliability items.",
        keyPoints: [
          "Degradation model: performance parameter Y(t) degrades over time. Failure is defined as Y(t) crossing a threshold.",
          "Advantage: failure time can be predicted from degradation data before actual failure — enabling much smaller sample sizes.",
          "Applications: battery capacity, LED luminosity, bearing vibration, coating thickness, catalytic converter efficiency.",
          "Acceleration: degradation tests are also accelerated using elevated temperature, humidity, or use rate.",
          "Wiener process and gamma process: stochastic models for monotonic degradation paths with random variability.",
          "Pseudo-failure time: extrapolate each unit's degradation path to the failure threshold — treat extrapolated times as failure data.",
          "Mixed degradation/failure data: some units may fail during testing; others reach end-of-test without crossing threshold (suspensions).",
        ],
        takeaway: "For high-reliability items (MTTF > 10× mission duration), degradation testing is the only practical alternative to astronomical sample sizes in a conventional demonstration test.",
      },
      {
        id: "cre-4-9", title: "Software Reliability Testing", duration: "10 min",
        summary: "Software reliability is a CRE BoK topic that requires different methods than hardware reliability. Software 'failures' are defects in code activated by specific input conditions.",
        keyPoints: [
          "Software reliability: probability that a software system performs without failure for a specified time under specified conditions.",
          "Software failure modes: incorrect output, unexpected termination, performance degradation, security vulnerability.",
          "Software reliability models: Jelinski-Moranda, Musa execution time model, NHPP models. Estimate remaining defect count and time to next failure.",
          "Testing types: unit testing (module level), integration testing (interface level), system testing, regression testing, stress testing.",
          "Code coverage metrics: statement coverage, branch coverage, MC/DC (Modified Condition/Decision Coverage — required for DO-178C Level A).",
          "Defect seeding: intentionally insert known defects to calibrate test effectiveness (how many of N seeded defects were found?).",
          "Software FMEA: analyses software functions and failure modes. Required by IEC 61508 and ISO 26262 for safety-related software.",
        ],
        takeaway: "Software reliability cannot be tested in — only designed in. Static analysis, formal methods, and rigorous design reviews are more effective than testing alone.",
      },
      {
        id: "cre-4-10", title: "Reliability Block Diagrams & Models", duration: "18 min",
        summary: "RBDs are the primary quantitative tool for computing system reliability from component reliabilities. The CRE must be able to build and compute RBDs for series, parallel, k-of-n, and bridge configurations.",
        keyPoints: [
          "Series: R_sys = ∏Rᵢ. Weakest-link logic — one failure brings down the system.",
          "Parallel (active redundancy): R_sys = 1 – ∏(1–Rᵢ). System fails only when all paths fail.",
          "k-of-n: R_sys = Σᵢ₌ₖⁿ C(n,i) Rⁱ(1–R)^(n–i). System works if at least k of n components work.",
          "Standby redundancy (cold): λ_sys = λ (switching failure rate dominates if switch is unreliable).",
          "Bridge configuration: non-reducible. Solved by conditional decomposition or path tracing.",
          "System MTTF (exponential components, series): MTTF_sys = 1/(λ₁+λ₂+…+λₙ).",
          "System MTTF (exponential, 2-parallel): MTTF_sys = 1/λ + 1/λ – 1/(2λ) = 3/(2λ).",
          "Importance measures: Birnbaum, Criticality, RAW, RRW. Direct design decisions and maintenance priorities.",
        ],
        takeaway: "Know the series and parallel MTTF formulas for exponential components by heart. These are the most commonly tested RBD calculations on the CRE exam.",
      },
      {
        id: "cre-4-11", title: "Physics of Failure & Failure Mechanisms", duration: "16 min",
        summary: "Physics-of-failure (PoF) models predict reliability from fundamental material and mechanical properties rather than from historical failure rate data. They are essential for novel designs with no field history.",
        keyPoints: [
          "Fatigue: cyclic stress causes crack initiation and propagation. Predicted by S-N curves (stress-life) or Miner's rule.",
          "Corrosion: electrochemical oxidation degrades material properties. Modelled by Arrhenius (temperature-activated).",
          "Electromigration: metal ion migration in conductors under high current density. Predicted by Black's equation: MTTF = A × J^(–n) × exp(Ea/kT).",
          "Dielectric breakdown: electric field degrades gate oxide in MOSFETs. Time-dependent dielectric breakdown (TDDB).",
          "Creep: high-temperature plastic deformation under sustained stress. Power-law creep model.",
          "Fretting: micro-slip at connector interfaces under vibration — causes high-resistance connections.",
          "PoF advantage: mechanism-specific predictions are more accurate than generic handbook predictions for novel technologies.",
        ],
        takeaway: "PoF models require knowing the dominant failure mechanism for your design. Wrong mechanism = wrong model = wrong reliability prediction. Confirm mechanism by failure analysis before modelling.",
      },
      {
        id: "cre-4-12", title: "Reliability Prediction Methods", duration: "14 min",
        summary: "Reliability prediction estimates product failure rates before testing or field data is available. Multiple methods exist — each with different accuracy, data requirements, and appropriate applications.",
        keyPoints: [
          "Parts count method (MIL-HDBK-217): sum of generic failure rates × part quality factor. Fast but pessimistic for modern components.",
          "Parts stress method: applies detailed stress factors (temperature, voltage, environment) to each component. More accurate than parts count but requires detailed design data.",
          "Similar equipment method: extrapolates from known reliability of similar fielded products — most accurate when heritage is directly comparable.",
          "Physics-of-failure prediction: mechanism-specific models from material properties and stress levels.",
          "Bayesian reliability prediction: combines prior information (handbook or heritage) with test data using Bayes' theorem.",
          "Prediction accuracy: MIL-HDBK-217 predictions are typically 3–10× pessimistic for modern semiconductors. Use with caution.",
          "Prediction use: relative comparison between design alternatives (which is better?) is more reliable than absolute prediction (what is the MTTF?).",
        ],
        takeaway: "Use reliability predictions for relative comparison and design trade-offs, not as the sole basis for contractual reliability claims. Always validate predictions with test data.",
      },
      {
        id: "cre-4-13", title: "Failure Models: Stress-Strength & Derating", duration: "12 min",
        summary: "Stress-strength analysis quantifies the probability of failure when stress and strength overlap. Derating is the primary design tool for preventing overstress failures.",
        keyPoints: [
          "Stress-strength interference: P_f = P(stress > strength) = ∫ f_S(x) × [1–F_T(x)] dx. Requires knowing both distributions.",
          "Gaussian interference: P_f = Φ[–(μ_T – μ_S)/√(σ²_T + σ²_S)]. Safety margin z = (μ_T – μ_S)/√(σ²_T + σ²_S).",
          "Safety factor = μ_T/μ_S. A safety factor of 2.0 does not mean zero probability of failure if there is variability in both.",
          "Derating: operating a component below its maximum rated stress level. Reduces failure rate significantly.",
          "Typical derating levels: resistors 50% power, capacitors 60% voltage, semiconductors 70–80% voltage/current.",
          "MIL-HDBK-338 and NAVSEA derating guidelines provide quantitative derating factors by component type.",
          "Parts derating specification (PDS): document that defines maximum allowable stress levels for each component in a design.",
        ],
        takeaway: "Always check stress-strength overlap for safety-critical components. A high mean safety factor with high variability can still have unacceptable failure probability.",
      },
      {
        id: "cre-4-14", title: "Design Prototyping & Virtual Testing", duration: "10 min",
        summary: "Prototyping and simulation enable reliability evaluation earlier in the design process, when changes are cheapest. Virtual testing is increasingly replacing physical prototypes for initial validation.",
        keyPoints: [
          "Rapid prototyping: 3D printing, CNC machining of prototype hardware for early mechanical validation.",
          "FEA (Finite Element Analysis): simulates structural stress, thermal gradients, and fatigue life in virtual models.",
          "CFD (Computational Fluid Dynamics): models thermal management, airflow, and fluid system behaviour.",
          "Solder joint fatigue simulation: combines FEA thermal analysis with Coffin-Manson model to predict solder joint life.",
          "Virtual HALT: FEA simulation of HALT stresses to predict failure locations before physical HALT is conducted.",
          "Digital twin: a continuously updated virtual model of the physical product — enables real-time condition monitoring and life prediction.",
          "Model validation: simulation results must be validated against physical test data before the model is used for reliability prediction.",
        ],
        takeaway: "Simulation results are only as good as their input material properties and boundary conditions. Always validate models against physical tests before using them for reliability decisions.",
      },
      {
        id: "cre-4-15", title: "Reliability Growth Modelling", duration: "16 min",
        summary: "Reliability growth models track the improvement in system reliability over time as failures are found and fixed during development testing. They enable prediction of achieved MTBF at programme end.",
        keyPoints: [
          "Crow-AMSAA (NHPP Power Law): cumulative failures E[N(t)] = λtᵝ. β<1 indicates growth (decreasing failure intensity).",
          "Reliability growth rate: α = 1–β. Higher α = faster growth. α = 0.5 is a typical planning value.",
          "Plotting: cumulative failures vs. cumulative test time on log-log scale. A straight line confirms the model.",
          "Current MTBF estimate: θ_c = 1/(λβt^(β–1)). Projected MTBF at end of programme: θ_f = 1/(λβT_f^(β–1)).",
          "Fix effectiveness factor (FEF): fraction of a failure mode's failure rate eliminated by the corrective action. Typical FEF = 0.7.",
          "Reliability growth planning (AMSAA planning model): defines required test time and initial MTBF to achieve target MTBF with specified confidence.",
          "MTBF tracking chart: management tool showing achieved MTBF vs. planned growth curve — flags when growth is lagging.",
        ],
        takeaway: "Plot your Crow-AMSAA curve after every test cycle. If the slope steepens (β increases), reliability growth has stalled — escalate immediately to review corrective action effectiveness.",
      },
    ],
  },
  {
    id: "cre-5",
    title: "Part V — Life-Cycle Reliability",
    subtitle: "DfR, maintainability & lifecycle optimisation",
    icon: Layers,
    color: "text-teal-600 bg-teal-50 dark:bg-teal-950/40",
    level: "CRE Part V",
    duration: "2 h 30 min",
    description: "Covers design for reliability (DfR) techniques, validation and verification, stress-strength analysis, Design of Experiments (DOE), human factors, Design for X (DfX), materials and components selection, parts standardisation, derating, tolerance stack-ups, burn-in, RCM, warranty analysis, and maintainability — as defined in ASQ CRE BoK §V.",
    toolHref: "/derating",
    resources: [],
    lessons: [
      {
        id: "cre-5-1", title: "Design Evaluation: Validation & Verification", duration: "14 min",
        summary: "Verification confirms the design meets its specifications. Validation confirms the product meets customer needs. Both are required for a complete reliability programme.",
        keyPoints: [
          "Verification: 'Did we build the design right?' Tests against specification (DVT — Design Verification Test).",
          "Validation: 'Did we build the right design?' Tests in real-world use conditions (DVP — Design Validation Plan).",
          "V-model: design decomposition (left side) and verification/validation (right side) mirror each other.",
          "Design review gates: PDR (Preliminary Design Review), CDR (Critical Design Review), PRR (Production Readiness Review).",
          "Checklists: formal design review checklists reduce the chance of overlooking known failure mechanisms.",
          "Test coverage matrix: maps each requirement to the test(s) that verify it. Every requirement must be traceable to at least one test.",
          "First Article Inspection (FAI): verifies the first production article matches the design intent before full production begins.",
        ],
        takeaway: "Validation must be done in the actual use environment, not the lab environment. Lab validation only catches specification compliance — it misses human factors and real-world variability.",
      },
      {
        id: "cre-5-2", title: "Stress-Strength Analysis", duration: "14 min",
        summary: "Stress-strength analysis quantifies the probability of failure when applied stress and material/component strength are probabilistic rather than deterministic values.",
        keyPoints: [
          "Failure occurs when stress (S) > strength (T) for that unit at that moment in time.",
          "Both stress and strength have distributions: f_S(s) and f_T(t). Overlap region = probability of failure.",
          "Gaussian interference model: P_f = Φ[–(μ_T–μ_S)/√(σ²_T+σ²_S)]. The z-score is the safety margin.",
          "Increasing the safety margin: increase μ_T (stronger material), decrease μ_S (reduce load), or reduce σ_T/σ_S (tighter control).",
          "Design margin validation: physical testing should confirm that the actual mean and variance of both stress and strength match the analysis assumptions.",
          "Dynamic stress-strength: strength degrades over time (fatigue, corrosion). Time-dependent P_f must be integrated over mission life.",
          "Probabilistic design tools: Monte Carlo simulation handles non-Gaussian and correlated stress/strength distributions.",
        ],
        takeaway: "A safety factor of 2.0 in the mean is not 'safe' if the standard deviations of stress and strength are large. Always compute P_f, not just the mean safety factor.",
      },
      {
        id: "cre-5-3", title: "Design of Experiments (DOE)", duration: "18 min",
        summary: "DOE is a systematic method for identifying which design parameters most affect reliability, and for optimising those parameters with a minimum number of tests.",
        keyPoints: [
          "Full factorial: tests all combinations of factor levels. 2^k design for k factors at 2 levels each. Complete but expensive.",
          "Fractional factorial: 2^(k–p) design. Tests a fraction of all combinations — assumes higher-order interactions are negligible.",
          "Main effect: effect of one factor averaged across all levels of other factors.",
          "Interaction effect: effect of one factor depends on the level of another factor. Cannot be detected without factorial design.",
          "Taguchi methods: parameter design (optimise nominal), tolerance design (set tolerances to minimise sensitivity). Uses signal-to-noise (S/N) ratios.",
          "Response Surface Methodology (RSM): finds the optimal combination of continuous factors using a mathematical model of the response surface.",
          "ANOVA: partitions total variation into contributions from each factor and interactions. F-test determines which effects are statistically significant.",
        ],
        takeaway: "Use DOE to optimise reliability — not just to demonstrate it. A well-designed reliability DOE can find the combination of design parameters that maximises life with fewer tests than trial-and-error.",
      },
      {
        id: "cre-5-4", title: "Reliability Optimisation", duration: "12 min",
        summary: "Reliability optimisation finds the design configuration that maximises system reliability subject to constraints (cost, weight, power). The CRE must know the key optimisation approaches.",
        keyPoints: [
          "Reliability allocation: distribute system reliability target to components. Methods: equal allocation, AGREE, minimum effort.",
          "Redundancy optimisation: determine optimal number and type of redundant units to maximise system reliability for a given cost.",
          "Component selection: choose components with highest reliability for given cost, stress level, and application environment.",
          "Derating optimisation: the optimal derating level balances the reliability improvement against size/cost penalties.",
          "Sensitivity analysis: determine which design parameters most affect system reliability — concentrate improvement effort here.",
          "Lagrange multiplier method: classic optimisation for reliability allocation subject to a total cost constraint.",
          "Genetic algorithms and simulation: used for complex, multi-constraint optimisation problems beyond analytical methods.",
        ],
        takeaway: "Reliability optimisation is not just about maximising reliability — it is about maximising reliability per unit cost. Constraint-aware optimisation produces better real-world results than unconstrained maximisation.",
      },
      {
        id: "cre-5-5", title: "Human Factors in Reliability", duration: "12 min",
        summary: "Human error is a significant contributor to system unreliability in operation and maintenance. Designing systems to be tolerant of predictable human errors is a key DfR technique.",
        keyPoints: [
          "Human Reliability Analysis (HRA): quantifies the probability of human error in a task sequence. THERP (Technique for Human Error Rate Prediction) is the standard method.",
          "Typical human error rate: 1 error per 1,000 operations for routine tasks under normal conditions. Rates rise sharply under stress, time pressure, or novel conditions.",
          "Error types: omission (step skipped), commission (wrong action), substitution (right action on wrong item), reversal.",
          "Poka-yoke (error-proofing): design features that make errors impossible or immediately obvious. Examples: asymmetric connectors, lockout/tagout, software interlocks.",
          "Anthropometrics: physical design must accommodate the range of users (5th–95th percentile). Ill-fitting interfaces increase error rate.",
          "Training effectiveness: trained tasks have error rates 10–100× lower than untrained tasks — but training decays without refresher programmes.",
          "Human factors in maintenance: accessibility, labelling, standardised tools, and lighting are the primary drivers of MTTR.",
        ],
        takeaway: "Never accept 'human error' as a final root cause. Always ask: what design or process change would make this error impossible, or immediately detectable?",
      },
      {
        id: "cre-5-6", title: "Design for X (DFX)", duration: "12 min",
        summary: "Design for X is a family of concurrent engineering techniques that optimise the design for specific lifecycle requirements simultaneously with performance requirements.",
        keyPoints: [
          "Design for Reliability (DfR): incorporates reliability requirements from concept. FMEA, RBD, ALT planning.",
          "Design for Manufacturability (DFM): minimises manufacturing variability that degrades reliability.",
          "Design for Testability (DFT): built-in test (BIT) enables rapid failure detection and isolation in the field.",
          "Design for Maintainability (DfMaint): accessibility, modularity, standard fasteners, minimal special tools.",
          "Design for Availability (DfA): balances MTBF and MTTR requirements. A = MTBF/(MTBF+MTTR).",
          "Design for Sustainability: reliability over the full product life reduces replacement frequency and environmental impact.",
          "DFX is applied simultaneously — a design that optimises DFR at the expense of DFM may have worse field reliability.",
        ],
        takeaway: "DFX requires all disciplines to collaborate from day one. A reliability engineer who works in isolation from manufacturing, test, and service will produce designs that look reliable on paper but fail in practice.",
      },
      {
        id: "cre-5-7", title: "Design for Reliability (DfR) Programme", duration: "16 min",
        summary: "DfR is a structured approach to embedding reliability requirements into the design process from concept through qualification. It integrates tools, processes, and management gates.",
        keyPoints: [
          "DfR programme elements: reliability requirements definition, FMEA, FTA, RBD, ALT planning, design reviews, reliability growth testing.",
          "Reliability programme plan (RPP): defines which DfR activities are required, when they are due, and who is responsible.",
          "Reliability target allocation: system target → subsystem → component requirements. Documented in component specifications.",
          "Physics-of-failure integration: PoF models applied at design stage to identify and mitigate dominant failure mechanisms.",
          "Thermal management: adequate heat dissipation is the most impactful DfR investment for electronics — Arrhenius shows 10°C reduction doubles life.",
          "Margin management: design margin is eroded by manufacturing variation, ageing, and environmental extremes. Manage margin explicitly.",
          "DfR vs. test-to-pass: testing to pass a specification is not DfR. DfR is about designing in robustness so that tests are confirming what was designed in.",
        ],
        takeaway: "The most valuable DfR tool is the FMEA written early by a cross-functional team. Everything else in the DfR programme flows from a well-executed FMEA.",
      },
      {
        id: "cre-5-8", title: "Materials & Components Selection", duration: "12 min",
        summary: "The choice of materials and components is a primary determinant of product reliability. The CRE must establish a process for selecting and qualifying components that meet reliability requirements.",
        keyPoints: [
          "Preferred parts list (PPL): approved, pre-qualified components from vetted suppliers. Reduces qualification burden for new designs.",
          "Materials selection criteria: strength, fatigue life, corrosion resistance, thermal properties, compatibility with process chemicals.",
          "Ashby materials selection charts: plot two material properties against each other to identify optimal material families for a given requirement.",
          "Component quality levels: JAN (military), Commercial, Industrial, Space. Higher quality = better screening, tighter tolerances, higher cost.",
          "COTS (Commercial Off-The-Shelf) components: lower cost but may lack mil-spec screening. Require uprating analysis before use in harsh environments.",
          "Counterfeit parts: a growing threat. Mitigation: approved supplier list, incoming inspection, XRF analysis, traceability.",
          "Lead-free (RoHS) impact: Sn-Ag-Cu solder has lower fatigue life than SnPb in thermal cycling — requires updated reliability models.",
        ],
        takeaway: "Component selection is a reliability decision, not just a purchasing decision. The materials engineer, reliability engineer, and procurement team must collaborate on every critical component.",
      },
      {
        id: "cre-5-9", title: "Parts Standardisation & System Simplification", duration: "10 min",
        summary: "Reducing part count and standardising components simplifies the design, reduces failure opportunities, and improves the reliability of both the product and the supply chain.",
        keyPoints: [
          "Parts count reduction: fewer parts = fewer failure modes = higher system reliability (for series systems).",
          "Parts standardisation: using the same part in multiple locations reduces the number of unique part types to qualify and stock.",
          "Modular design: replaceable modules with defined interfaces reduce repair time (MTTR) and enable design flexibility.",
          "Simplification paradox: adding a redundant component increases part count but may increase system reliability. Analyse net effect.",
          "Tolerance stack-up: simplified interfaces reduce assembly tolerance stack-up, which improves yield and reduces variability.",
          "Supplier consolidation: fewer unique parts → fewer suppliers → less supply chain risk.",
          "Design-to-cost: simplification reduces design, manufacturing, and service costs simultaneously with reliability improvement.",
        ],
        takeaway: "For series systems, every part added to a design reduces system reliability. Justify every part — if it does not serve a unique function, it should not be in the design.",
      },
      {
        id: "cre-5-10", title: "Maintenance Strategies", duration: "14 min",
        summary: "The maintenance strategy defines how failures are detected, prevented, and corrected during product operation. The right strategy depends on failure mode, consequence, and cost.",
        keyPoints: [
          "Corrective maintenance (CM): run-to-failure. Economical for low-consequence, low-cost-to-repair failures.",
          "Preventive maintenance (PM): time-based replacement or service. Economical for wear-out failures with predictable life.",
          "Predictive maintenance (PdM): condition monitoring triggers maintenance when degradation exceeds threshold. Most cost-effective for expensive assets.",
          "Reliability-centred maintenance (RCM): MIL-HDBK-1522. Systematic analysis to select the most appropriate maintenance strategy for each failure mode.",
          "RCM decision logic: Is the failure evident? Is it safety-critical? Does PM restore function? If not → run-to-failure or redesign.",
          "Proactive maintenance: eliminates root causes of failure before they occur (contamination control, lubrication analysis).",
          "Maintenance interval optimisation: PM interval that minimises total cost (PM cost + failure cost) using the bathtub curve.",
        ],
        takeaway: "Time-based PM is only cost-effective for wear-out failures (β > 1). Applying time-based PM to random-failure (exponential) failure modes wastes money without improving reliability.",
      },
      {
        id: "cre-5-11", title: "Preventive Maintenance Analysis", duration: "12 min",
        summary: "PM analysis determines the optimal maintenance interval and task list for a given failure mode. It uses reliability data and cost models to minimise total maintenance cost.",
        keyPoints: [
          "PM effectiveness: PM is only effective for failure modes with an increasing failure rate (β > 1 in Weibull).",
          "Age replacement policy: replace at fixed interval T regardless of condition. Optimal T minimises cost/unit time.",
          "Optimal PM interval: T* = arg min [(C_p + C_f R̄(T)) / MTTF restricted to (0,T)]. C_p = PM cost, C_f = failure cost.",
          "Block replacement: replace all units at fixed intervals (even if recently replaced after failure). Simpler to administer.",
          "Maintenance task analysis (MTA): identifies maintenance tasks, tools, skills, time, and parts required for each task.",
          "PM task types: inspection, lubrication, calibration, cleaning, adjustment, replacement.",
          "FMEA input to PM: FMEA Detection column identifies the detection method — PM tasks should target failure modes with poor detection.",
        ],
        takeaway: "Calculate the cost ratio C_f/C_p before prescribing PM. If failure cost is only 2–3× the PM cost, frequent PM may not be economical. Run-to-failure may be the right strategy.",
      },
      {
        id: "cre-5-12", title: "Corrective Maintenance Analysis", duration: "10 min",
        summary: "Corrective maintenance analysis defines the tasks, resources, and time required to restore a failed system to operation. It directly determines MTTR and system availability.",
        keyPoints: [
          "MTTR components: fault detection time, administrative delay, logistic delay, active repair time, checkout time.",
          "Active repair time: driven by design (accessibility, diagnostics, modularity). The only component the designer controls.",
          "Lognormal distribution: MTTR is typically lognormally distributed across a population of maintenance actions.",
          "M_max (maximum maintenance time): the 95th percentile of MTTR — the metric often specified in availability contracts.",
          "BIT (Built-In Test): detects and isolates faults automatically. Reduces detection + isolation time. Target: ≥ 95% fault coverage.",
          "Spares provisioning: if a spare part is not available, logistics delay dominates MTTR — eliminating all active repair time savings.",
          "LRU (Line Replaceable Unit) design: modular design that allows replace-and-return rather than board-level repair in the field.",
        ],
        takeaway: "Design for maintainability from day one. Accessibility, clear labelling, and LRU modularity are always cheaper to design in than to retrofit after field feedback.",
      },
    ],
  },
];

function loadProgress(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}

function saveProgress(done: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...done]));
}

function useProgress() {
  const [done, setDone] = useState<Set<string>>(() => loadProgress());
  const toggle = useCallback((lessonId: string) => {
    setDone(prev => {
      const next = new Set(prev);
      if (next.has(lessonId)) next.delete(lessonId); else next.add(lessonId);
      saveProgress(next);
      return next;
    });
  }, []);
  return { done, toggle };
}

function DownloadButton({ resourceId, label, type }: { resourceId: string; label: string; type: "pdf" | "pptx" }) {
  const [loading, setLoading] = useState(false);
  const handleDownload = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`/api/training/download/${resourceId}`);
      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
      const blob = await resp.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `${label}.${type}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } catch (e: unknown) {
      alert(`Download failed: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally { setLoading(false); }
  };
  return (
    <Button variant="outline" size="sm" onClick={handleDownload} disabled={loading} className="gap-1.5 text-xs">
      {type === "pdf" ? <FileText className="w-3.5 h-3.5" /> : <Presentation className="w-3.5 h-3.5" />}
      {loading ? "Downloading…" : label}
      <Download className="w-3 h-3 ml-0.5 opacity-60" />
    </Button>
  );
}

function LessonItem({ lesson, isDone, toggle }: { lesson: Lesson; isDone: boolean; toggle: () => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={cn(
      "rounded-lg border transition-all duration-150 overflow-hidden",
      isDone ? "border-emerald-200 dark:border-emerald-800/50" : "border-border/60",
      expanded && !isDone ? "border-primary/30 shadow-sm" : ""
    )}>
      <button
        onClick={() => setExpanded(e => !e)}
        className={cn(
          "w-full flex items-center gap-3 p-3 text-left transition-colors",
          isDone ? "bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-950/30" : "bg-card hover:bg-muted/40"
        )}
      >
        <div className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-mono font-bold transition-colors",
          isDone ? "bg-emerald-500 text-white" : "bg-secondary text-muted-foreground"
        )}>
          {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
        </div>
        <span className={cn("flex-1 text-sm font-medium", isDone && "line-through text-muted-foreground")}>{lesson.title}</span>
        <span className="text-xs text-muted-foreground font-mono shrink-0 mr-1">{lesson.duration}</span>
        <ChevronDown className={cn("w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200", expanded && "rotate-180")} />
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 space-y-3 bg-card border-t border-border/40">
          <p className="text-sm text-muted-foreground leading-relaxed">{lesson.summary}</p>
          <div className="space-y-1.5">
            {lesson.keyPoints.map((pt, i) => (
              <div key={i} className="flex gap-2 text-sm">
                <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
                <span className="leading-relaxed">{pt}</span>
              </div>
            ))}
          </div>
          <div className="rounded-md bg-primary/5 border border-primary/15 px-3 py-2">
            <p className="text-xs font-semibold text-primary mb-0.5 font-mono uppercase tracking-wide">Key Takeaway</p>
            <p className="text-sm text-foreground leading-relaxed">{lesson.takeaway}</p>
          </div>
          <Button
            size="sm"
            variant={isDone ? "outline" : "default"}
            onClick={toggle}
            className={cn("gap-1.5 text-xs", isDone && "text-muted-foreground")}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isDone ? "Mark Incomplete" : "Mark as Complete"}
          </Button>
        </div>
      )}
    </div>
  );
}

function ModuleCard({ mod, done, onClick }: { mod: Module; done: Set<string>; onClick: () => void }) {
  const completedCount = mod.lessons.filter(l => done.has(l.id)).length;
  const pct = Math.round((completedCount / mod.lessons.length) * 100);
  const Icon = mod.icon;
  return (
    <Card className="group cursor-pointer hover:shadow-md transition-all duration-200 border-border/60 hover:border-primary/30" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", mod.color)}>
            <Icon className="w-5 h-5" />
          </div>
          <Badge variant="secondary" className={cn("text-[10px] font-mono shrink-0 mt-0.5", LEVEL_COLOR[mod.level])}>
            {mod.level}
          </Badge>
        </div>
        <div className="mt-3">
          <h3 className="font-semibold text-sm leading-tight group-hover:text-primary transition-colors">{mod.title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{mod.subtitle}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{mod.description}</p>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>{completedCount}/{mod.lessons.length} lessons</span><span>{pct}%</span>
          </div>
          <Progress value={pct} className="h-1.5" />
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="w-3 h-3" />{mod.duration}</div>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      </CardContent>
    </Card>
  );
}

function ModuleDetail({ mod, done, toggle, onBack }: { mod: Module; done: Set<string>; toggle: (id: string) => void; onBack: () => void }) {
  const [, navigate] = useLocation();
  const Icon = mod.icon;
  const completedCount = mod.lessons.filter(l => done.has(l.id)).length;
  const pct = Math.round((completedCount / mod.lessons.length) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground -ml-2">← Back to Training</Button>
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center shrink-0", mod.color)}>
          <Icon className="w-7 h-7" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{mod.title}</h1>
            <Badge variant="secondary" className={cn("text-[10px] font-mono", LEVEL_COLOR[mod.level])}>{mod.level}</Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">{mod.description}</p>
          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{mod.duration}</span>
            <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" />{mod.lessons.length} lessons</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" />{completedCount} completed</span>
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted-foreground font-mono"><span>Course progress</span><span>{pct}%</span></div>
        <Progress value={pct} className="h-2" />
      </div>
      <div className="flex flex-wrap gap-2">
        {mod.toolHref !== "/" && (
          <Button size="sm" onClick={() => navigate(mod.toolHref)} className="gap-1.5">
            <ExternalLink className="w-4 h-4" /> Open {mod.title.split(" ")[0]} Tool
          </Button>
        )}
        {mod.resources.map(r => <DownloadButton key={r.resourceId} resourceId={r.resourceId} label={r.label} type={r.type} />)}
      </div>
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Click any lesson to expand its content</p>
        <div className="space-y-2">
          {mod.lessons.map(lesson => (
            <LessonItem key={lesson.id} lesson={lesson} isDone={done.has(lesson.id)} toggle={() => toggle(lesson.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CurriculumList({ modules, done, toggle, onOpenModule }: {
  modules: Module[];
  done: Set<string>;
  toggle: (id: string) => void;
  onOpenModule: (mod: Module) => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(modules.map(m => m.id)));
  const toggleModule = (id: string) => setExpanded(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <div className="space-y-3">
      {modules.map(mod => {
        const Icon = mod.icon;
        const completedCount = mod.lessons.filter(l => done.has(l.id)).length;
        const pct = Math.round((completedCount / mod.lessons.length) * 100);
        const isExpanded = expanded.has(mod.id);
        return (
          <div key={mod.id} className="rounded-lg border border-border/60 overflow-hidden">
            <button
              onClick={() => toggleModule(mod.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors bg-card"
            >
              <div className={cn("w-7 h-7 rounded-md flex items-center justify-center shrink-0", mod.color)}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">{mod.title}</span>
                  <Badge variant="secondary" className={cn("text-[9px] font-mono shrink-0", LEVEL_COLOR[mod.level])}>
                    {mod.level}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-muted-foreground">{completedCount}/{mod.lessons.length} lessons</span>
                  <div className="flex-1 max-w-32">
                    <Progress value={pct} className="h-1" />
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{pct}%</span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />{mod.duration}
                  </span>
                </div>
              </div>
              <ChevronDown className={cn("w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200", isExpanded && "rotate-180")} />
            </button>
            {isExpanded && (
              <div className="border-t border-border/40 divide-y divide-border/30">
                {mod.lessons.map((lesson, idx) => {
                  const isDone = done.has(lesson.id);
                  return (
                    <div key={lesson.id} className={cn(
                      "flex items-center gap-3 px-4 py-2.5 text-sm group",
                      isDone ? "bg-emerald-50/60 dark:bg-emerald-950/10" : "bg-card hover:bg-muted/30 transition-colors"
                    )}>
                      <button
                        onClick={() => toggle(lesson.id)}
                        title={isDone ? "Mark incomplete" : "Mark complete"}
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                          isDone
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "border-border/60 hover:border-emerald-400"
                        )}
                      >
                        {isDone && <CheckCircle2 className="w-3 h-3" />}
                      </button>
                      <span className="w-5 text-xs text-muted-foreground font-mono text-right shrink-0">{idx + 1}</span>
                      <button
                        onClick={() => onOpenModule(mod)}
                        className={cn(
                          "flex-1 text-left leading-snug transition-colors hover:text-primary",
                          isDone && "line-through text-muted-foreground"
                        )}
                      >
                        {lesson.title}
                      </button>
                      <span className="text-xs text-muted-foreground font-mono shrink-0">{lesson.duration}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Training() {
  const [selected, setSelected] = useState<Module | null>(null);
  const [section, setSection] = useState<"process" | "courses" | "asq" | "questions">("process");
  const [tab, setTab] = useState("all");
  const [asqTab, setAsqTab] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const { done, toggle } = useProgress();

  const allModules = [...MODULES, ...ASQ_MODULES];
  const totalLessons = allModules.reduce((s, m) => s + m.lessons.length, 0);
  const completedLessons = allModules.reduce((s, m) => s + m.lessons.filter(l => done.has(l.id)).length, 0);
  const overallPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const filtered = tab === "all" ? MODULES : MODULES.filter(m => m.level.toLowerCase() === tab);
  const asqFiltered = asqTab === "all" ? ASQ_MODULES : ASQ_MODULES.filter(m => m.level === asqTab);

  if (selected) {
    return (
      <Layout>
        <div className="max-w-3xl animate-in fade-in duration-500 pb-12">
          <ModuleDetail mod={selected} done={done} toggle={toggle} onBack={() => setSelected(null)} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 pb-12">
        <PageHeader title="Training" subtitle="Reliability engineering courses & quick reference materials" />

        <Card className="p-5 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-mono uppercase tracking-widest text-primary mb-1">Overall Progress</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">{overallPct}%</span>
                <span className="text-sm text-muted-foreground">{completedLessons} / {totalLessons} lessons</span>
              </div>
              <Progress value={overallPct} className="h-2 mt-3" />
            </div>
          </div>
        </Card>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-2 p-1 bg-secondary/50 rounded-lg w-fit">
            <button
              onClick={() => setSection("process")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                section === "process" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Map className="w-4 h-4" />
              Process Map
            </button>
            <button
              onClick={() => setSection("courses")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                section === "courses" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BookOpen className="w-4 h-4" />
              Engineering Courses
            </button>
            <button
              onClick={() => setSection("asq")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                section === "asq" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Award className="w-4 h-4" />
              ASQ CRE Exam Prep
            </button>
            <button
              onClick={() => setSection("questions")}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                section === "questions" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <PenLine className="w-4 h-4" />
              Practice Questions
            </button>
          </div>
          <div className="flex gap-1 p-1 bg-secondary/50 rounded-lg">
            <button
              onClick={() => setView("grid")}
              title="Grid view"
              className={cn(
                "p-2 rounded-md transition-all",
                view === "grid" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView("list")}
              title="List view"
              className={cn(
                "p-2 rounded-md transition-all",
                view === "list" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutList className="w-4 h-4" />
            </button>
          </div>
        </div>

        {section === "process" && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                  <Map className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-primary mb-1">DfR Lifecycle</p>
                  <h2 className="text-xl font-bold mb-2">Design for Reliability — Full Process Map</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl">
                    Reliability must be built in from the start. Each phase of the product lifecycle has a defined 3-step subprocess and a specific set of tools.
                    Lessons learned in the field feed back into the next product's planning phase, creating a continuous improvement loop.
                    Use this map as your guide as a new practitioner.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="flex gap-0 min-w-[900px]">
                {[
                  {
                    num: "1", label: "Product Planning", sublabel: "Define · Model · Allocate",
                    headerColor: "bg-blue-600", borderColor: "border-blue-200 dark:border-blue-900/50", bgColor: "bg-blue-50/50 dark:bg-blue-950/20",
                    steps: [
                      { num: "1", label: "Define Requirements", icon: Target, color: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600",
                        desc: "Translate customer needs into measurable reliability targets — MTBF, B10 life, mission environment.",
                        tools: [] as { label: string; href: string }[],
                        note: "Inputs: customer usage data, competitive benchmarks, warranty history." },
                      { num: "2", label: "Model the System", icon: GitMerge, color: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600",
                        desc: "Build a Reliability Block Diagram — model redundancy and failure logic.",
                        tools: [{ label: "RBD", href: "/rbd" }] as { label: string; href: string }[], note: "" },
                      { num: "3", label: "Allocate & Validate", icon: LineChart, color: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600",
                        desc: "Break system target to components; validate feasibility against historical Weibull data.",
                        tools: [{ label: "Life Data Analysis", href: "/life-data" }] as { label: string; href: string }[], note: "" },
                    ],
                  },
                  {
                    num: "2", label: "Design & Development", sublabel: "Identify · Understand · Remove",
                    headerColor: "bg-amber-500", borderColor: "border-amber-200 dark:border-amber-900/50", bgColor: "bg-amber-50/50 dark:bg-amber-950/20",
                    steps: [
                      { num: "1", label: "Identify Failure Modes", icon: Search, color: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500",
                        desc: "Discover failure modes early — in design, not in the customer's home.",
                        tools: [{ label: "FMEA", href: "/fmea" }, { label: "FTA", href: "/fta" }, { label: "HALT", href: "/halt" }] as { label: string; href: string }[], note: "" },
                      { num: "2", label: "Understand Failure Modes", icon: Lightbulb, color: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500",
                        desc: "Physics of failure, root cause analysis, stress/strength dynamics, parts-count MTBF prediction.",
                        tools: [{ label: "Stress-Strength", href: "/stress-strength" }, { label: "S-N Curve", href: "/sn-analysis" }, { label: "Reliability Prediction", href: "/reliability-prediction" }] as { label: string; href: string }[], note: "" },
                      { num: "3", label: "Remove Failure Modes", icon: Wrench, color: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500",
                        desc: "Material selection, design guidelines, and engineering corrective actions.",
                        tools: [] as { label: string; href: string }[],
                        note: "Corrective actions tracked later in FRACAS (Phase 4)." },
                    ],
                  },
                  {
                    num: "3", label: "Verification & Validation", sublabel: "Plan · Test · Demonstrate",
                    headerColor: "bg-teal-600", borderColor: "border-teal-200 dark:border-teal-900/50", bgColor: "bg-teal-50/50 dark:bg-teal-950/20",
                    steps: [
                      { num: "1", label: "Plan Tests", icon: LayoutGrid, color: "text-teal-700 dark:text-teal-300", numBg: "bg-teal-600",
                        desc: "Choose test method, calculate sample size and test time, prioritize by risk score — before hardware commit.",
                        tools: [{ label: "Risk Matrix", href: "/risk-matrix" }, { label: "Reliability Demo", href: "/reliability-demo" }] as { label: string; href: string }[], note: "" },
                      { num: "2", label: "Execute Tests", icon: FlaskConical, color: "text-teal-700 dark:text-teal-300", numBg: "bg-teal-600",
                        desc: "Multi-environment stress (MEOST), ALT to quantify field life, and Crow-AMSAA growth tracking.",
                        tools: [{ label: "MEOST", href: "/meost" }, { label: "ALT — Arrhenius", href: "/alt" }, { label: "Reliability Growth", href: "/reliability-growth" }] as { label: string; href: string }[], note: "" },
                      { num: "3", label: "Demonstrate Compliance", icon: CheckCircle2, color: "text-teal-700 dark:text-teal-300", numBg: "bg-teal-600",
                        desc: "Statistically prove MTBF meets the Phase 1 target — time-terminated, binomial, or sequential test.",
                        tools: [{ label: "Reliability Demo", href: "/reliability-demo" }, { label: "ALT", href: "/alt" }] as { label: string; href: string }[], note: "" },
                    ],
                  },
                  {
                    num: "4", label: "Field & Deployment", sublabel: "Report · Analyze · Correct",
                    headerColor: "bg-emerald-600", borderColor: "border-emerald-200 dark:border-emerald-900/50", bgColor: "bg-emerald-50/50 dark:bg-emerald-950/20",
                    steps: [
                      { num: "1", label: "Report", icon: Activity, color: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600",
                        desc: "Capture every field failure: symptom, conditions, timing, and cost impact.",
                        tools: [{ label: "FRACAS", href: "/fracas" }] as { label: string; href: string }[], note: "" },
                      { num: "2", label: "Analyze", icon: Lightbulb, color: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600",
                        desc: "Root cause, MTTR/MTBF trending, fleet availability impact.",
                        tools: [{ label: "Maintainability", href: "/maintainability" }] as { label: string; href: string }[], note: "" },
                      { num: "3", label: "Correct & Prevent", icon: CheckCircle2, color: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600",
                        desc: "Implement fixes, close the FRACAS loop, and verify recurrence rate drops.",
                        tools: [{ label: "FRACAS", href: "/fracas" }] as { label: string; href: string }[],
                        note: "Lessons feed back into Phase 1 for the next product generation." },
                    ],
                  },
                ].map((phase, pi, arr) => (
                  <div key={phase.num} className="flex items-stretch">
                    <div className={cn("rounded-xl border flex-1 overflow-hidden min-w-[210px]", phase.borderColor, phase.bgColor)}>
                      <div className={cn("px-4 py-3 text-white", phase.headerColor)}>
                        <p className="text-[10px] font-mono uppercase tracking-widest opacity-80">Phase {phase.num}</p>
                        <p className="text-sm font-bold leading-tight">{phase.label}</p>
                        <p className="text-[10px] opacity-75 mt-0.5">{phase.sublabel}</p>
                      </div>
                      <div className="p-3 space-y-3">
                        {phase.steps.map(step => {
                          const StepIcon = step.icon;
                          return (
                            <div key={step.num} className="bg-background/70 rounded-lg p-2.5 border border-border/40">
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className={cn("w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 text-white", step.numBg)}>
                                  {step.num}
                                </span>
                                <span className={cn("text-[11px] font-bold", step.color)}>{step.label}</span>
                              </div>
                              <p className="text-[10px] text-muted-foreground leading-snug mb-1.5">{step.desc}</p>
                              {step.tools.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {step.tools.map(t => (
                                    <a key={t.href} href={t.href} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-background border border-border/60 hover:border-primary/40 transition-colors">
                                      {t.label}
                                      <ArrowRight className="w-2 h-2 opacity-40" />
                                    </a>
                                  ))}
                                </div>
                              )}
                              {step.note && <p className="text-[9px] text-muted-foreground italic mt-1">{step.note}</p>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {pi < arr.length - 1 && (
                      <div className="flex items-center justify-center w-8 shrink-0">
                        <ArrowRight className="w-5 h-5 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-primary/30 bg-primary/5 px-6 py-3 flex items-center gap-3">
              <div className="flex-1 border-t border-dashed border-primary/30" />
              <div className="text-center shrink-0">
                <p className="text-[10px] font-mono uppercase tracking-widest text-primary">Lessons Learned Feedback Loop</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Field failure data → Phase 1 Requirements for the next product generation</p>
              </div>
              <div className="flex-1 border-t border-dashed border-primary/30" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { phase: "Product Planning", insight: "Start with a reliability target before any design work. A Weibull fit from a similar legacy product is your best baseline.", color: "text-blue-700 dark:text-blue-300", bg: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50" },
                { phase: "Design & Development", insight: "The cost to fix a failure mode grows 10× at each subsequent phase. An FMEA before hardware is your cheapest insurance.", color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50" },
                { phase: "Verification & Validation", insight: "Accelerated tests must trigger the same failure mechanism that field conditions produce — not a different one at higher stress.", color: "text-teal-700 dark:text-teal-300", bg: "bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800/50" },
                { phase: "Field & Deployment", insight: "A closed FRACAS loop is worth more than any single tool. If failures aren't reported, they can't be fixed in the next generation.", color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50" },
              ].map(card => (
                <div key={card.phase} className={cn("rounded-lg border p-4", card.bg)}>
                  <p className={cn("text-[10px] font-mono uppercase tracking-widest mb-2", card.color)}>{card.phase}</p>
                  <p className="text-xs text-foreground leading-relaxed">{card.insight}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "courses" && (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="bg-secondary/50">
              <TabsTrigger value="all">All Courses</TabsTrigger>
              <TabsTrigger value="beginner">Beginner</TabsTrigger>
              <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
              <TabsTrigger value="advanced">Advanced</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="mt-4">
              {view === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filtered.map(mod => (
                    <ModuleCard key={mod.id} mod={mod} done={done} onClick={() => setSelected(mod)} />
                  ))}
                </div>
              ) : (
                <CurriculumList modules={filtered} done={done} toggle={toggle} onOpenModule={setSelected} />
              )}
            </TabsContent>
          </Tabs>
        )}

        {section === "questions" && (
          <div className="space-y-5">
            <div className="rounded-lg border border-sky-200 dark:border-sky-800/50 bg-sky-50 dark:bg-sky-950/20 p-4">
              <div className="flex gap-3 items-start">
                <PenLine className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-sky-800 dark:text-sky-300">ASQ CRE Sample Practice Questions — Parts 22–31</p>
                  <p className="text-xs text-sky-700 dark:text-sky-400 mt-1">
                    Multiple-choice questions sourced from the ASQ Reliability &amp; Risk Division Tech Spot series.
                    Covers Weibull analysis, exponential distribution, system reliability, ALT, statistics, FTA, FMEA, FRACAS, reliability allocation, tolerance stack-up and more.
                    Select an answer for immediate feedback and a full step-by-step solution. Many solutions include an "Open in tool" link that launches the matching ReliaSuite calculator pre-loaded with the problem.
                  </p>
                </div>
              </div>
            </div>
            <CREQuiz />
          </div>
        )}

        {section === "asq" && (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/20 p-4">
              <div className="flex gap-3 items-start">
                <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">ASQ Certified Reliability Engineer (CRE) Exam Prep</p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                    Five modules aligned to the ASQ CRE Body of Knowledge. Exam: 165 questions, 4.5 hours, open-book.
                    Requires 8 years experience (4 waived with Bachelor's degree), 3 years in a decision-making role.
                  </p>
                </div>
              </div>
            </div>
            <Tabs value={asqTab} onValueChange={setAsqTab}>
              <TabsList className="bg-secondary/50 flex-wrap h-auto gap-1">
                <TabsTrigger value="all">All Parts</TabsTrigger>
                <TabsTrigger value="CRE Part I">Part I</TabsTrigger>
                <TabsTrigger value="CRE Part II">Part II</TabsTrigger>
                <TabsTrigger value="CRE Part III">Part III</TabsTrigger>
                <TabsTrigger value="CRE Part IV">Part IV</TabsTrigger>
                <TabsTrigger value="CRE Part V">Part V</TabsTrigger>
              </TabsList>
              <TabsContent value={asqTab} className="mt-4">
                {view === "grid" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {asqFiltered.map(mod => (
                      <ModuleCard key={mod.id} mod={mod} done={done} onClick={() => setSelected(mod)} />
                    ))}
                  </div>
                ) : (
                  <CurriculumList modules={asqFiltered} done={done} toggle={toggle} onOpenModule={setSelected} />
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </Layout>
  );
}
