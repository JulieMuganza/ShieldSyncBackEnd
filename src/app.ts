import express from "express";
import cors from "cors";
import fileRoutes from "./modules/file/file.route";
import authRoutes from "./modules/auth/auth.route";
import teamsRoutes from "./modules/teams/teams.route";
import auditRoutes from "./modules/audit/audit.route";
import aiRoutes from "./modules/ai/ai.route";
import chatRoutes from "./modules/chat/chat.router";
import messageRoutes from "./modules/message/message.router";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/files", fileRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/teams", teamsRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/messages", messageRoutes);

app.use(errorHandler);

export default app;
