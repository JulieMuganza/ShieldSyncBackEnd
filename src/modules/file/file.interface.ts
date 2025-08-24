import { File, SecurityScan, RiskLevel } from '@prisma/client';

/**
 * Extended file type with relations
 */


export type FileWithRelations = File & {
  securityScan?: SecurityScan | null;
  messages?: Array<{
    id: string;
    text: string;
    createdAt: Date;
  }> | null;
};

/**
 * File creation payload
 */

export interface FileCreateData {
  filename: string;
  size: number;
  mimetype: string;
  fileUrl: string;
  fileType?: string;
  uploader?: string;
  recipient?: string;
  chatId?: string;
  roomId?: string;
  username?: string;
  securityScan?: {
    riskLevel: RiskLevel;
    riskScore: number;
    flaggedKeywords: string[];
  };
}
export interface CreateFileDto {
  filename: string;
  size: number;
  mimetype: string;
  fileUrl: string;
  fileType?: string | null;
  uploader?: string | null;
  recipient?: string | null;
  chatId?: string | null;
  roomId?: string | null;
  username?: string | null;
  securityScan?: {
    riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
    riskScore: number;
    flaggedKeywords: string[];
  } | null;
}

/**
 * File response DTO
 */
export interface FileResponseDto {
  id: string;
  filename: string;
  fileUrl: string | null;
  size: number;
  mimetype: string;
  status: 'Pending' | 'Validated' | 'Reviewed' | 'Flagged';
  createdAt: Date;
  updatedAt: Date;
  uploader?: string | null;
  recipient?: string | null;
  securityInfo?: {
    riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
    flaggedKeywords?: string[];
  };
}

/**
 * File list response DTO
 */
export interface FileListResponseDto {
  data: FileResponseDto[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
  };
}

/**
 * File filter options
 */
export interface FileFilterOptions {
  status?: 'Pending' | 'Validated' | 'Reviewed' | 'Flagged' | Array<'Pending' | 'Validated' | 'Reviewed' | 'Flagged'>;
  riskLevel?: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE' | Array<'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'>;
  uploader?: string;
  recipient?: string;
  createdAfter?: Date;
  createdBefore?: Date;
  search?: string;
}

/**
 * File update payload
 */
export interface UpdateFileDto {
  status?: 'Pending' | 'Validated' | 'Reviewed' | 'Flagged';
  securityScan?: {
    riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
    riskScore: number;
    flaggedKeywords: string[];
  };
}