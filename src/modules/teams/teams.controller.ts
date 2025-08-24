// src/modules/teams/teams.controller.ts
import { Request, Response } from "express";
import { handleIncomingTeamsMessage } from "./teams.service";

export async function handleTeamsWebhook(req: Request, res: Response) {
  try {
    const result = await handleIncomingTeamsMessage(req.body);
    res.status(200).json({ message: "Webhook processed", result });
  } catch (err) {
    console.error("Teams webhook error:", err);
    res.status(500).json({ error: "Internal server error", details: err });
  }
}
