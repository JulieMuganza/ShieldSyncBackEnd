// src/modules/auth/otp.service.ts

import { PrismaClient } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";

const prisma = new PrismaClient();

export async function generateOtp(email: string) {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  await prisma.otp.create({
    data: { id: uuidv4(), code, email, expiresAt },
  });

  return code;
}

export async function verifyOtp(email: string, code: string) {
  const otpRecord = await prisma.otp.findFirst({
    where: { email, code },
    orderBy: { expiresAt: "desc" },
  });

  if (!otpRecord || otpRecord.expiresAt < new Date()) return false;

  await prisma.otp.deleteMany({ where: { email } }); // clean up
  return true;
}
