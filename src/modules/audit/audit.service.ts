import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { CreateAuditLogInput } from "./audit.types";

export async function createAuditLog(data: Prisma.AuditLogCreateInput) {
  return prisma.auditLog.create({ data });
}

export async function getAllAuditLogs() {
  return prisma.auditLog.findMany({ orderBy: { timestamp: "desc" } });
}
