import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import lifeDataRouter from "./life-data";
import rbdRouter from "./rbd";
import fmeaRouter from "./fmea";
import fracasRouter from "./fracas";
import dashboardRouter from "./dashboard";
import snAnalysisRouter from "./sn-analysis";
import simulateRouter from "./simulate";
import trainingRouter from "./training";
import calcRouter from "./calc";
import anthropicRouter from "./anthropic/index.js";
import agentConfigsRouter from "./agent-configs.js";
import knowledgeDocsRouter from "./knowledge-docs.js";
import knowledgeWikiRouter from "./knowledge-wiki.js";
import toolArtifactsRouter from "./tool-artifacts.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(lifeDataRouter);
router.use(rbdRouter);
router.use(fmeaRouter);
router.use(fracasRouter);
router.use(dashboardRouter);
router.use(snAnalysisRouter);
router.use(simulateRouter);
router.use(trainingRouter);
router.use(calcRouter);
router.use(anthropicRouter);
router.use(agentConfigsRouter);
router.use(knowledgeDocsRouter);
router.use(knowledgeWikiRouter);
router.use(toolArtifactsRouter);

export default router;
