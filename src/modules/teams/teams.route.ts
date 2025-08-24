// src/modules/teams/teams.route.ts
import { Router } from "express";
import { handleTeamsWebhook } from "./teams.controller";

const router = Router();

router.post("/webhook", handleTeamsWebhook);

export default router;
