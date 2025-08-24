// Update AuditAction to include TEAMS_FILE_SHARE
export type AuditAction =
  | "UPLOAD"
  | "DOWNLOAD"
  | "ANALYSIS"
  | "TEAMS_FILE_SHARE"; // Add this

export interface CreateAuditLogInput {
  fileId: string;
  fileName: string;
  userId: string;
  userEmail: string;
  action: AuditAction; // Now includes TEAMS_FILE_SHARE
  alert?: boolean;
  reason?: string;
}
