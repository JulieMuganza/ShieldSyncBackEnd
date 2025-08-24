// src/config/index.ts
export const config = {
  jwtSecret: process.env.JWT_SECRET || "shieldsync_secret",
  msTeamsApiKey: process.env.TEAMS_API_KEY,
  aiApiKey: process.env.AI_API_KEY,
};
