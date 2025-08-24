export type AuditAction =
  | "UPLOAD"
  | "DOWNLOAD"
  | "ANALYSIS"
  | "TEAMS_FILE_SHARE"; // Added new action type

export interface CreateAuditLogInput {
  fileId: string;
  fileName: string;
  userId: string;
  userEmail: string;
  action: AuditAction; // Now includes TEAMS_FILE_SHARE
  alert?: boolean;
  reason?: string;
}
// Add export keyword
export interface TeamsMessage {
  senderEmail: string;
  recipientEmail: string;
  fileName: string;
  fileUrl: string;
}
