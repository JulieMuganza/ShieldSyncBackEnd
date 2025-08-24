import { Router } from "express";
import { analyzeFileHandler } from "./ai.controller";

const router = Router();

router.post("/analyze", analyzeFileHandler);

export default router;
