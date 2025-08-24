// src/index.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./config/prisma";
import authRoutes from "./modules/auth/auth.route";
import chatRoutes from "./modules/chat/chat.router";
import fileRoutes from "./modules/file/file.route";
import { handleSocketConnection } from "./sockets/socket";
import path from 'path';

dotenv.config();
// import http from 'http';
import { Server } from "socket.io";

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || "https://shieldsync.vercel.app";

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/secure_uploads', express.static(path.join(__dirname, '../secure_uploads')));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat",chatRoutes);
app.use("/api/files",fileRoutes);
// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});


// Health Check
app.get("/", (_req, res) => {
  res.send("ShieldSync Backend Running!");
});

// Server + DB Init
async function startServer() {
  try {
    await prisma.$connect();
    console.log("✅ PostgreSQL connected");

    const server = app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
    const io = new Server(server, {
      cors: {
        origin: FRONTEND_URL,
        methods: ["GET", "POST", "DELETE", "PATCH", "PUT"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
      },
    });
    // WebSocket
    handleSocketConnection(io);
  } catch (err) {
    console.error("❌ PostgreSQL connection error:", err);
    process.exit(1);
  }
}

startServer();
