import axios from "axios";
import { scanFile } from "../ai/ai.service";
import { createAuditLog } from "../audit/audit.service";
import { TeamsMessage } from "./teams.types";

async function downloadFile(
  url: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
    });

    // Handle ArrayBuffer conversion safely
    const arrayBuffer = response.data as ArrayBuffer;
    const buffer = Buffer.from(arrayBuffer);

    return {
      buffer,
      mimeType: response.headers["content-type"] || "application/octet-stream",
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("File download failed:", errorMessage);
    throw new Error(`Could not download file: ${errorMessage}`);
  }
}

export async function handleIncomingTeamsMessage(data: TeamsMessage) {
  const { senderEmail, fileName, fileUrl } = data;

  try {
    const { buffer, mimeType } = await downloadFile(fileUrl);
    const analysisResult = await scanFile(buffer, mimeType);

    await createAuditLog({
      fileId: `teams-${Date.now()}`,
      fileName,
      userId: senderEmail,
      userEmail: senderEmail,
      action: "TEAMS_FILE_SHARE",
      alert: analysisResult.riskLevel !== "NONE",
      reason:
        analysisResult.threats.length > 0
          ? `Detected threats: ${analysisResult.threats.join(", ")}`
          : undefined,
    });

    return {
      alert: analysisResult.riskLevel !== "NONE",
      threats: analysisResult.threats,
      riskLevel: analysisResult.riskLevel,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Teams message processing error:", errorMessage);

    await createAuditLog({
      fileId: "error",
      fileName,
      userId: senderEmail,
      userEmail: senderEmail,
      action: "TEAMS_FILE_SHARE",
      alert: true,
      reason: `Processing failed: ${errorMessage}`,
    });

    throw new Error(`Teams processing failed: ${errorMessage}`);
  }
}
