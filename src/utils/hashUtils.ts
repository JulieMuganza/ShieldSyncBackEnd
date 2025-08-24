// src/utils/hashUtils.ts
import crypto from "crypto";

export const generateFileHash = (
  buffer: Buffer,
  algorithm = "sha256"
): string => {
  return crypto.createHash(algorithm).update(buffer).digest("hex");
};
