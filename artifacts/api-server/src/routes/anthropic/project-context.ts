import { db } from "@workspace/db";
import {
  projectsTable,
  fmeaStudiesTable,
  fmeaFailureModesTable,
  fracasReportsTable,
  lifeDataAnalysesTable,
  rbdDiagramsTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

export async function buildProjectContext(projectId: number): Promise<string> {
  const sections: string[] = [];

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) return "No project found.";

  sections.push(`## Project: ${project.name}
- Description: ${project.description ?? "Not specified"}
- Status: ${project.status}
- Created: ${project.createdAt.toISOString().slice(0, 10)}`);

  const fmeaStudies = await db.select().from(fmeaStudiesTable).where(eq(fmeaStudiesTable.projectId, projectId));
  if (fmeaStudies.length > 0) {
    const fmeaLines: string[] = [`## FMEA Studies (${fmeaStudies.length} total)`];
    for (const study of fmeaStudies) {
      const modes = await db.select().from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.studyId, study.id));
      fmeaLines.push(`\n### FMEA: ${study.name} (System: ${study.systemName}, Rev ${study.revision})`);
      fmeaLines.push(`- Total failure modes: ${modes.length}`);
      const highRpn = modes.filter(m => m.rpn > 200);
      const unmitigated = modes.filter(m => m.severity >= 8 && !m.recommendedActions);
      fmeaLines.push(`- High RPN (>200): ${highRpn.length}`);
      fmeaLines.push(`- Unmitigated high-severity (S≥8, no action): ${unmitigated.length}`);

      if (modes.length > 0) {
        fmeaLines.push("\n| Component | Failure Mode | Effect | S | O | D | RPN | Actions |");
        fmeaLines.push("|---|---|---|---|---|---|---|---|");
        const sorted = [...modes].sort((a, b) => b.rpn - a.rpn).slice(0, 15);
        for (const m of sorted) {
          const actions = m.recommendedActions ? m.recommendedActions.slice(0, 40) + (m.recommendedActions.length > 40 ? "…" : "") : "None";
          fmeaLines.push(`| ${m.component} | ${m.failureMode} | ${m.failureEffect.slice(0, 30)} | ${m.severity} | ${m.occurrence} | ${m.detection} | **${m.rpn}** | ${actions} |`);
        }
        if (modes.length > 15) fmeaLines.push(`*(showing top 15 by RPN; ${modes.length - 15} more)*`);
      }
    }
    sections.push(fmeaLines.join("\n"));
  } else {
    sections.push("## FMEA Studies\nNo FMEA studies found for this project.");
  }

  const fracasReports = await db.select().from(fracasReportsTable)
    .where(eq(fracasReportsTable.projectId, projectId))
    .orderBy(desc(fracasReportsTable.createdAt))
    .limit(30);

  if (fracasReports.length > 0) {
    const openReports = fracasReports.filter(r => r.status === "open");
    const criticalReports = fracasReports.filter(r => r.severity === "critical");
    const lines: string[] = [
      `## FRACAS Reports (${fracasReports.length} total, ${openReports.length} open, ${criticalReports.length} critical)`,
    ];
    lines.push("\n| # | Title | System | Failure Mode | Root Cause | Status | Severity |");
    lines.push("|---|---|---|---|---|---|---|");
    for (const r of fracasReports) {
      const rootCause = r.rootCause ? r.rootCause.slice(0, 35) + (r.rootCause.length > 35 ? "…" : "") : "Unknown";
      const fm = r.failureMode ? r.failureMode.slice(0, 30) : "—";
      lines.push(`| ${r.reportNumber} | ${r.title.slice(0, 30)} | ${r.system} | ${fm} | ${rootCause} | ${r.status} | ${r.severity} |`);
    }

    const bySystem = fracasReports.reduce<Record<string, number>>((acc, r) => {
      acc[r.system] = (acc[r.system] ?? 0) + 1;
      return acc;
    }, {});
    const topSystems = Object.entries(bySystem).sort((a, b) => b[1] - a[1]).slice(0, 5);
    lines.push("\n**Failures by system:**");
    for (const [sys, count] of topSystems) {
      lines.push(`- ${sys}: ${count} reports`);
    }

    const repeatedComponents = fracasReports.reduce<Record<string, number>>((acc, r) => {
      if (r.component) acc[r.component] = (acc[r.component] ?? 0) + 1;
      return acc;
    }, {});
    const repeated = Object.entries(repeatedComponents).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]);
    if (repeated.length > 0) {
      lines.push("\n**⚠ Systemic failure components (3+ reports):**");
      for (const [comp, count] of repeated) lines.push(`- ${comp}: ${count} failures`);
    }
    sections.push(lines.join("\n"));
  } else {
    sections.push("## FRACAS Reports\nNo failure reports found for this project.");
  }

  const lifeAnalyses = await db.select().from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.projectId, projectId));
  if (lifeAnalyses.length > 0) {
    const lines: string[] = [`## Life Data Analyses (${lifeAnalyses.length} total)`];
    lines.push("\n| Name | Distribution | Method | β (shape) | η (scale) | MTTF | R(90%) |");
    lines.push("|---|---|---|---|---|---|---|");
    for (const a of lifeAnalyses) {
      const beta = a.beta != null ? a.beta.toFixed(3) : "—";
      const eta = a.eta != null ? a.eta.toFixed(1) : "—";
      const mttf = a.mttf != null ? a.mttf.toFixed(1) : "—";
      const r90 = a.reliability90 != null ? (a.reliability90 * 100).toFixed(1) + "%" : "—";
      lines.push(`| ${a.name} | ${a.distributionType} | ${a.estimationMethod.toUpperCase()} | ${beta} | ${eta} | ${mttf} | ${r90} |`);
    }

    const weibullAnalyses = lifeAnalyses.filter(a => a.distributionType === "weibull" && a.beta != null);
    if (weibullAnalyses.length > 0) {
      lines.push("\n**Weibull shape factor interpretation:**");
      for (const a of weibullAnalyses) {
        if (a.beta == null) continue;
        let interpretation = "";
        if (a.beta < 1) interpretation = "Infant mortality — manufacturing or assembly quality issue likely";
        else if (a.beta < 1.5) interpretation = "Near-random failure — overstress or external damage dominant";
        else if (a.beta < 3) interpretation = "Early wear-out — gradual degradation, fatigue, or corrosion";
        else interpretation = "Rapid wear-out — concentrated wear mechanism, well-defined life limit";
        lines.push(`- **${a.name}** (β=${a.beta.toFixed(2)}): ${interpretation}`);
      }
    }
    sections.push(lines.join("\n"));
  } else {
    sections.push("## Life Data Analyses\nNo life data analyses found. Engineer should upload failure time data and fit a distribution.");
  }

  const rbds = await db.select().from(rbdDiagramsTable).where(eq(rbdDiagramsTable.projectId, projectId));
  if (rbds.length > 0) {
    const lines: string[] = [`## Reliability Block Diagrams (${rbds.length} total)`];
    for (const r of rbds) {
      lines.push(`- **${r.name}**: System reliability = ${r.systemReliability != null ? (r.systemReliability * 100).toFixed(2) + "%" : "Not computed"}, MTTF = ${r.systemMttf != null ? r.systemMttf.toFixed(1) + " hrs" : "Not computed"}`);
    }
    sections.push(lines.join("\n"));
  } else {
    sections.push("## Reliability Block Diagrams\nNo RBD models found.");
  }

  return sections.join("\n\n");
}
