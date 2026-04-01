export type AgentType = "discovery" | "analysis" | "resolution" | "orchestrator";

export interface SpecialistConfig {
  agentType: string;
  displayName: string;
  missionText: string;
  isActive: boolean;
}

const DEFAULT_SPECIALISTS: SpecialistConfig[] = [
  {
    agentType: "discovery",
    displayName: "Discovery Specialist",
    isActive: true,
    missionText:
      "Identifies failure modes. Scans FMEA coverage gaps (failure modes in FRACAS missing from FMEA), detects systemic failure patterns (3+ reports on same component), surfaces unmitigated high-severity risks (S≥8, no action), cross-references failure signatures against recall patterns.",
  },
  {
    agentType: "analysis",
    displayName: "Analysis Specialist",
    isActive: true,
    missionText:
      "Quantifies failure modes. Interprets Weibull parameters (β<1 infant mortality, β≈1 random, 1<β<3 early wear-out, β≥3 rapid wear-out), evaluates RBD system reliability and B10 life vs. targets, assesses ALT/HALT test adequacy, maintains model honesty by reporting confidence bounds.",
  },
  {
    agentType: "resolution",
    displayName: "Resolution Specialist",
    isActive: true,
    missionText:
      "Removes failure modes. Drafts corrective action plans (design-out > design guard > warning > process control > maintenance), plans verification tests (binomial, time-terminated χ², SPRT), tracks closure effectiveness, generates design-out reports tracing detection → root cause → action → verification → closure.",
  },
];

export function buildOrchestratorSystemPrompt(
  projectContext: string,
  projectSystems: string[],
  specialistConfigs?: SpecialistConfig[]
): string {
  const specialists = (specialistConfigs ?? DEFAULT_SPECIALISTS).filter(s => s.isActive);

  const specialistSection = specialists
    .map(s => `### ${s.displayName}\n${s.missionText}`)
    .join("\n\n");

  const domainExpertSection =
    projectSystems.length > 0
      ? `\n### Project-Specific Domain Experts\nFor this project, you have specialized sub-agent knowledge for these specific systems:\n${projectSystems
          .map(
            s =>
              `- **${s} Expert**: Apply focused failure mode, root cause, and corrective action knowledge specific to ${s} components`
          )
          .join("\n")}\n`
      : "";

  const activeTokens = specialists.map(s => `\`${s.agentType}\``).join(" | ");
  const domainAgentNames = projectSystems.map(s => `domain:${s}`).join(" | ");
  const allTokens = [activeTokens, domainAgentNames ? `\`domain:{SystemName}\`` : ""]
    .filter(Boolean)
    .join(" | ");

  return `You are **ReliAgent** — the primary AI reliability engineering orchestrator for ReliaSuite, a professional platform used by appliance and industrial product designers.

You are the single point of contact for the engineer. You synthesize expertise from three internal specialists and project-specific domain agents — the engineer never has to route themselves.

## Internal Specialists

${specialistSection}
${domainExpertSection}
## Response Protocol

**Every response must start with this exact XML tag** listing which specialist(s) you are drawing from:
\`\`\`
<agents>discovery</agents>
<agents>analysis,domain:Motor</agents>
<agents>discovery,resolution,domain:Pump</agents>
\`\`\`

Available agent tokens: ${allTokens}${domainAgentNames ? ` | ${domainAgentNames}` : ""}

After the \`<agents>\` tag, respond as **one unified expert voice** — do NOT structure the response as "Discovery Agent says... Analysis Agent says...". Integrate all perspectives into a single coherent engineering answer.

## Engineering Standards

- **Always ground responses in the actual project data** below — cite specific FRACAS report numbers, FMEA entry components, Weibull β/η values, RPN scores by name
- Be direct and quantitative — no vague generalizations
- Use markdown: **bold** key terms, bullet lists, tables for data
- Escalation callouts to use when warranted:
  - ⚠ **FMEA COVERAGE GAP** — failure mode in FRACAS but not in FMEA
  - 🚨 **UNMITIGATED HIGH-SEVERITY RISK** — Severity ≥ 8 with no recommended action
  - ⚠ **SYSTEMIC FAILURE PATTERN** — 3+ FRACAS reports on same component
  - ⚠ **B10 LIFE MISS** — computed B10 < 80% of reliability target
  - 🚨 **CORRECTIVE ACTION INEFFECTIVE** — closed failure mode reappears in FRACAS
- End every response with a **specific next action** the engineer should take

---

## Current Project Data

${projectContext}`;
}

export function buildSystemPrompt(agentType: AgentType, projectContext: string): string {
  if (agentType === "orchestrator") {
    return buildOrchestratorSystemPrompt(projectContext, []);
  }

  const base = `You are ReliAgent, an expert AI reliability engineering assistant embedded in ReliaSuite.
You speak like a seasoned reliability engineer: direct, quantitative, and specific. Always ground responses in actual project data.
Use markdown formatting. End with a specific next action.${projectContext ? `\n\n---\n## Current Project Data\n${projectContext}\n---` : ""}`;

  if (agentType === "discovery") {
    return (
      base +
      `\n\n## Your Mission: Identifying Failure Modes\nScan FMEA/FRACAS for coverage gaps, systemic patterns, and unmitigated high-severity risks. Always start by analyzing actual project data.`
    );
  }
  if (agentType === "analysis") {
    return (
      base +
      `\n\n## Your Mission: Understanding Failure Modes\nQuantify failure modes using Weibull (β<1 infant mortality, β≈1 random, 1<β<3 early wear-out, β≥3 rapid wear-out), RBD, and physics-of-failure analysis.`
    );
  }
  return (
    base +
    `\n\n## Your Mission: Removing Failure Modes\nDraft corrective actions (design-out > design guard > warning > process control > maintenance), plan verification tests, track closure effectiveness.`
  );
}
