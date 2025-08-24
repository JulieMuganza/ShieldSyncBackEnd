import { Request, Response } from "express";
import { createAuditLog, getAllAuditLogs } from "./audit.service";

export async function logAudit(req: Request, res: Response) {
  try {
    const log = await createAuditLog(req.body);
    res.status(201).json(log);
  } catch (error) {
    res.status(500).json({ message: "Audit log failed", error });
  }
}


export async function fetchAuditLogs(_req: Request, res: Response) {
  try {
    const logs = await getAllAuditLogs();
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch logs", error });
  }
}
