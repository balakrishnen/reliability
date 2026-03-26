import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import lifeDataRouter from "./life-data";
import rbdRouter from "./rbd";
import fmeaRouter from "./fmea";
import fracasRouter from "./fracas";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(lifeDataRouter);
router.use(rbdRouter);
router.use(fmeaRouter);
router.use(fracasRouter);
router.use(dashboardRouter);

export default router;
