import { Router } from "express";
import health from "./health.js";
import authRouter from "./auth.js";
import portfolio from "./portfolio.js";
import analytics from "./analytics.js";
import optimization from "./optimization.js";
import risk from "./risk.js";
import market from "./market.js";
import backtesting from "./backtesting.js";
import news from "./news.js";
import stress from "./stress.js";

const router = Router();

router.use(health);
router.use(authRouter);
router.use(portfolio);
router.use(analytics);
router.use(optimization);
router.use(risk);
router.use(market);
router.use(backtesting);
router.use(news);
router.use(stress);

export default router;
