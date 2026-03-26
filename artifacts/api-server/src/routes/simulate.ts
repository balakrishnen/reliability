import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  projectsTable,
  lifeDataAnalysesTable, lifeDataPointsTable,
  rbdDiagramsTable, rbdBlocksTable, rbdConnectionsTable,
  fmeaStudiesTable, fmeaFailureModesTable,
  fracasReportsTable,
  snAnalysesTable, snDataPointsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

// Ensure a "Demo Project" exists and return its id
async function getDemoProjectId(): Promise<number> {
  const existing = await db.select().from(projectsTable).where(eq(projectsTable.name, "Demo Project"));
  if (existing.length > 0) return existing[0].id;
  const [proj] = await db.insert(projectsTable).values({
    name: "Demo Project",
    description: "Automatically generated demo data — feel free to edit or delete",
    status: "active",
    manager: "ReliaSuite Demo",
  }).returning();
  return proj.id;
}

// ─── Life Data Analysis ────────────────────────────────────────────────────────
router.post("/simulate/life-data", async (_req, res) => {
  const projectId = await getDemoProjectId();

  const [analysis] = await db.insert(lifeDataAnalysesTable).values({
    projectId,
    name: "Turbine Blade — Weibull Fatigue (Demo)",
    distributionType: "weibull",
    estimationMethod: "mle",
    description: "Simulated rotary bending fatigue data for a high-pressure turbine blade made of IN-718.",
  }).returning();

  const points = [
    { time: 4820, suspended: false, quantity: 1 },
    { time: 6310, suspended: false, quantity: 1 },
    { time: 7450, suspended: false, quantity: 1 },
    { time: 8100, suspended: false, quantity: 1 },
    { time: 9220, suspended: false, quantity: 1 },
    { time: 10050, suspended: false, quantity: 1 },
    { time: 11400, suspended: false, quantity: 1 },
    { time: 12800, suspended: false, quantity: 1 },
    { time: 13500, suspended: true, quantity: 1 },  // suspended / censored
    { time: 14200, suspended: false, quantity: 1 },
    { time: 15600, suspended: true, quantity: 1 },  // suspended / censored
    { time: 16900, suspended: false, quantity: 1 },
    { time: 18200, suspended: false, quantity: 1 },
  ];

  await db.insert(lifeDataPointsTable).values(
    points.map(p => ({ analysisId: analysis.id, ...p }))
  );

  res.status(201).json({ id: analysis.id, message: "Life data demo created" });
});

// ─── RBD ──────────────────────────────────────────────────────────────────────
router.post("/simulate/rbd", async (_req, res) => {
  const projectId = await getDemoProjectId();

  const [diagram] = await db.insert(rbdDiagramsTable).values({
    projectId,
    name: "Aircraft Hydraulic System (Demo)",
    description: "Simulated series-parallel hydraulic system: pump, dual-redundant actuators, and filter.",
  }).returning();

  const blockDefs = [
    { name: "Hydraulic Pump",       reliability: 0.992, mttf: 12000, failureRate: 1 / 12000 },
    { name: "Pressure Regulator",   reliability: 0.998, mttf: 50000, failureRate: 1 / 50000 },
    { name: "Actuator A (Primary)", reliability: 0.975, mttf: 8000,  failureRate: 1 / 8000 },
    { name: "Actuator B (Backup)",  reliability: 0.975, mttf: 8000,  failureRate: 1 / 8000 },
    { name: "Return Filter",        reliability: 0.999, mttf: 80000, failureRate: 1 / 80000 },
  ];

  const insertedBlocks = await db.insert(rbdBlocksTable).values(
    blockDefs.map((b, i) => ({
      diagramId: diagram.id,
      name: b.name,
      blockType: "component",
      reliability: b.reliability,
      mttf: b.mttf,
      failureRate: b.failureRate,
      redundancyType: "none",
      positionX: i * 170,
      positionY: i === 2 ? 80 : i === 3 ? 160 : 120,
    }))
  ).returning();

  // Connections: 0→1, 1→2, 1→3 (parallel actuators), 2→4, 3→4
  const conns = [
    { fromBlockId: insertedBlocks[0].id, toBlockId: insertedBlocks[1].id },
    { fromBlockId: insertedBlocks[1].id, toBlockId: insertedBlocks[2].id },
    { fromBlockId: insertedBlocks[1].id, toBlockId: insertedBlocks[3].id },
    { fromBlockId: insertedBlocks[2].id, toBlockId: insertedBlocks[4].id },
    { fromBlockId: insertedBlocks[3].id, toBlockId: insertedBlocks[4].id },
  ];
  await db.insert(rbdConnectionsTable).values(conns.map(c => ({ ...c, diagramId: diagram.id })));

  res.status(201).json({ id: diagram.id, message: "RBD demo created" });
});

// ─── FMEA ─────────────────────────────────────────────────────────────────────
router.post("/simulate/fmea", async (_req, res) => {
  const projectId = await getDemoProjectId();

  const [study] = await db.insert(fmeaStudiesTable).values({
    projectId,
    name: "Electric Drive Motor — DFMEA (Demo)",
    systemName: "Electric Drive Motor",
    revision: "A",
  }).returning();

  const modes = [
    {
      component: "Stator Winding",
      function: "Generate rotating magnetic field",
      failureMode: "Winding short circuit",
      failureEffect: "Motor stalls; vehicle loses propulsion",
      failureCause: "Moisture ingress, insulation aging",
      severity: 9, occurrence: 4, detection: 5,
      currentControls: "Hipot test at EOL, conformal coating",
      recommendedActions: "Add moisture sensor; improve seal IP rating",
      responsibility: "Electrical Eng.",
    },
    {
      component: "Rotor Bearing",
      function: "Support rotor shaft rotation",
      failureMode: "Bearing seizure",
      failureEffect: "Rotor locks; potential housing damage",
      failureCause: "Lubrication starvation, contamination",
      severity: 8, occurrence: 3, detection: 4,
      currentControls: "Grease-packed sealed bearings",
      recommendedActions: "Vibration monitoring; scheduled replacement",
      responsibility: "Mech. Eng.",
    },
    {
      component: "Hall Sensor",
      function: "Provide rotor position feedback",
      failureMode: "Signal dropout",
      failureEffect: "Loss of torque control; rough operation",
      failureCause: "ESD damage, connector corrosion",
      severity: 7, occurrence: 5, detection: 3,
      currentControls: "ESD protection diodes",
      recommendedActions: "Redundant sensor; hermetic connector",
      responsibility: "Electronics Eng.",
    },
    {
      component: "Motor Controller PCB",
      function: "PWM switching & current regulation",
      failureMode: "MOSFET over-temperature",
      failureEffect: "Shutdown or permanent damage",
      failureCause: "Inadequate heat sinking, duty cycle >80%",
      severity: 9, occurrence: 3, detection: 2,
      currentControls: "Thermal fuse, NTC thermistor monitoring",
      recommendedActions: "Derate MOSFET by 30%; add heat spreader",
      responsibility: "Power Electronics",
    },
    {
      component: "Housing / Enclosure",
      function: "Protect internal components",
      failureMode: "Seal failure (IP violation)",
      failureEffect: "Moisture/dust entry; secondary failures",
      failureCause: "Gasket degradation, over-tightening",
      severity: 6, occurrence: 4, detection: 6,
      currentControls: "IP67 gasket, torque specs on assembly",
      recommendedActions: "Rubber lip seal instead of flat gasket",
      responsibility: "Mech. Eng.",
    },
    {
      component: "Resolver / Encoder",
      function: "Absolute position measurement",
      failureMode: "Encoder output stuck high",
      failureEffect: "Runaway condition; safety interlock fires",
      failureCause: "EMI coupling, firmware bug",
      severity: 10, occurrence: 2, detection: 2,
      currentControls: "Watchdog timer, CRC check",
      recommendedActions: "Dual-redundant encoder; HW safety monitor",
      responsibility: "Safety Eng.",
    },
  ];

  await db.insert(fmeaFailureModesTable).values(
    modes.map(m => ({ studyId: study.id, ...m }))
  );

  res.status(201).json({ id: study.id, message: "FMEA demo created" });
});

// ─── FRACAS ───────────────────────────────────────────────────────────────────
router.post("/simulate/fracas", async (_req, res) => {
  const projectId = await getDemoProjectId();

  const reports = [
    {
      reportNumber: "FR-2024-001",
      title: "Hydraulic Line Fracture — Actuator Port",
      description: "Hairline crack found in the high-pressure hydraulic line at the actuator port fitting during scheduled inspection. Crack length ~3 mm. No fluid loss observed yet.",
      failureDate: "2024-03-12",
      system: "Hydraulic System",
      subsystem: "Actuator Assembly",
      component: "HP Line – Port A",
      failureMode: "Fatigue crack (fretting)",
      severity: "critical",
      status: "corrective-action",
      assignedTo: "M. García",
    },
    {
      reportNumber: "FR-2024-002",
      title: "Stator Winding Insulation Degradation",
      description: "Hipot test at EOL showed reduced insulation resistance (2.1 MΩ, below 5 MΩ limit) on Phase B winding. Attributed to moisture ingress during wet-climate testing.",
      failureDate: "2024-04-05",
      system: "Electric Drive System",
      subsystem: "Motor",
      component: "Stator Winding – Phase B",
      failureMode: "Insulation breakdown",
      severity: "major",
      status: "closed",
      assignedTo: "T. Yamamoto",
    },
    {
      reportNumber: "FR-2024-003",
      title: "Hall Sensor Signal Dropout — Intermittent",
      description: "Intermittent loss of Hall sensor feedback on Unit #A1724 during vibration testing (15–20 Hz sweep). Signal loss lasts 10–80 ms. Suspected connector micro-fretting.",
      failureDate: "2024-05-20",
      system: "Electric Drive System",
      subsystem: "Motor Controller",
      component: "Hall Sensor – Ch. 2",
      failureMode: "Intermittent open circuit",
      severity: "major",
      status: "analysis",
      assignedTo: "S. Park",
    },
    {
      reportNumber: "FR-2024-004",
      title: "Rotor Bearing Vibration Above Limit",
      description: "Bearing vibration reading 4.2 mm/s RMS (limit: 3.5 mm/s) observed after 2,200 h of operation. Oil sample shows elevated Fe particles (120 ppm vs. 40 ppm baseline).",
      failureDate: "2024-06-01",
      system: "Electric Drive System",
      subsystem: "Motor",
      component: "Rear Rotor Bearing",
      failureMode: "Wear / micro-pitting",
      severity: "major",
      status: "containment",
      assignedTo: "R. Ahmed",
    },
    {
      reportNumber: "FR-2024-005",
      title: "Pressure Sensor Offset Drift > ±2%",
      description: "Pressure sensor reading 2.4% above reference at 200 bar after 6 months of service. Within specification (±3%) but trending. Calibration shift suspected from thermal cycling.",
      failureDate: "2024-06-15",
      system: "Hydraulic System",
      subsystem: "Sensing & Control",
      component: "P-Sensor – Line 1",
      failureMode: "Calibration drift",
      severity: "minor",
      status: "open",
      assignedTo: "L. Chen",
    },
    {
      reportNumber: "FR-2024-006",
      title: "Return Filter Bypass Valve Stuck Open",
      description: "Return filter bypass valve found stuck open during maintenance. Filter was bypassed for unknown duration. Possible contamination of hydraulic fluid downstream.",
      failureDate: "2024-07-08",
      system: "Hydraulic System",
      subsystem: "Filtration",
      component: "Bypass Valve – Return Line",
      failureMode: "Valve stuck open (debris)",
      severity: "critical",
      status: "analysis",
      assignedTo: "M. García",
    },
  ];

  const inserted = await db.insert(fracasReportsTable).values(
    reports.map(r => ({ projectId, ...r }))
  ).returning();

  res.status(201).json({ ids: inserted.map(r => r.id), message: "FRACAS demo created" });
});

// ─── S-N Curve ────────────────────────────────────────────────────────────────
router.post("/simulate/sn-analysis", async (_req, res) => {
  const [analysis] = await db.insert(snAnalysesTable).values({
    name: "Aluminum 2024-T3 — Axial Fatigue (Demo)",
    material: "Al 2024-T3",
    description: "Zero-mean axial fatigue data for aerospace-grade aluminum alloy 2024-T3 per ASTM E466.",
    method: "maxlike_full",
    cycleLimit: 1e7,
  }).returning();

  const points = [
    { load: 420, cycles: 8500,    runout: false },
    { load: 380, cycles: 18000,   runout: false },
    { load: 350, cycles: 38000,   runout: false },
    { load: 320, cycles: 82000,   runout: false },
    { load: 300, cycles: 190000,  runout: false },
    { load: 285, cycles: 380000,  runout: false },
    { load: 270, cycles: 820000,  runout: false },
    { load: 260, cycles: 1900000, runout: false },
    { load: 250, cycles: 4200000, runout: false },
    { load: 240, cycles: 7800000, runout: false },
    { load: 235, cycles: 10000000, runout: true },
    { load: 230, cycles: 10000000, runout: true },
  ];

  await db.insert(snDataPointsTable).values(
    points.map(p => ({ analysisId: analysis.id, ...p }))
  );

  res.status(201).json({ id: analysis.id, message: "S-N demo created" });
});

export default router;
