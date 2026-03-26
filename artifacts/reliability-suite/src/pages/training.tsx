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
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  level: "Beginner" | "Intermediate" | "Advanced";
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
    color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40",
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
  Advanced: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400",
};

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

export default function Training() {
  const [selected, setSelected] = useState<Module | null>(null);
  const [tab, setTab] = useState("all");
  const { done, toggle } = useProgress();

  const totalLessons = MODULES.reduce((s, m) => s + m.lessons.length, 0);
  const completedLessons = MODULES.reduce((s, m) => s + m.lessons.filter(l => done.has(l.id)).length, 0);
  const overallPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const filtered = tab === "all" ? MODULES : MODULES.filter(m => m.level.toLowerCase() === tab);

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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="col-span-1 sm:col-span-2 p-5 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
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
          <Card className="p-5">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">Quick Downloads</p>
            <div className="space-y-2">
              <DownloadButton resourceId="dfr-basics" label="DfR Basics Slides" type="pptx" />
              <DownloadButton resourceId="qt-weibull" label="Weibull++ QR" type="pdf" />
              <DownloadButton resourceId="qt-blocksim" label="BlockSim QR" type="pdf" />
              <DownloadButton resourceId="qt-xfmea" label="XFMEA QR" type="pdf" />
            </div>
          </Card>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="all">All Courses</TabsTrigger>
            <TabsTrigger value="beginner">Beginner</TabsTrigger>
            <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
          </TabsList>
          <TabsContent value={tab} className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(mod => (
                <ModuleCard key={mod.id} mod={mod} done={done} onClick={() => setSelected(mod)} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
