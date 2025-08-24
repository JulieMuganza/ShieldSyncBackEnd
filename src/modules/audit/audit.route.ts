import { Router } from "express";
import { logAudit, fetchAuditLogs } from "./audit.controller";

const router = Router();

router.post("/", logAudit);
router.get("/", fetchAuditLogs);

export default router;
