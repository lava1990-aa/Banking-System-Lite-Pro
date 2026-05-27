import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import accountsRouter from "./accounts";
import transactionsRouter from "./transactions";
import dashboardRouter from "./dashboard";
import cardsRouter from "./cards";
import beneficiariesRouter from "./beneficiaries";
import savingsRouter from "./savings";
import loansRouter from "./loans";
import notificationsRouter from "./notifications";
import supportRouter from "./support";
import adminRouter from "./admin";
import auditLogsRouter from "./auditLogs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(accountsRouter);
router.use(transactionsRouter);
router.use(dashboardRouter);
router.use(cardsRouter);
router.use(beneficiariesRouter);
router.use(savingsRouter);
router.use(loansRouter);
router.use(notificationsRouter);
router.use(supportRouter);
router.use(adminRouter);
router.use(auditLogsRouter);

export default router;
