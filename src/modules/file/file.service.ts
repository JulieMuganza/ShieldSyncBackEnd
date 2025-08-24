import { PrismaClient } from '@prisma/client';
import {
  FileWithRelations,
  CreateFileDto,
  FileFilterOptions,
  UpdateFileDto
} from './file.interface';

const prisma = new PrismaClient();

export class FileService {
  // Create a new file with optional security scan
  async createFile(data: CreateFileDto): Promise<FileWithRelations> {
    const fileId = `${Date.now()}-${data.filename.replace(/[^a-zA-Z0-9]/g, '-')}`;
    return await prisma.file.create({
      data: {
        filename: data.filename,
        fileId: fileId,
        size: data.size,
        mimetype: data.mimetype,
        fileUrl: data.fileUrl,
        fileType: data.fileType,
        uploader: data.uploader,
        recipient: Array.isArray(data.recipient)
          ? data.recipient[0]
          : data.recipient || null,
        chatId: data.chatId,
        roomId: data.roomId,
        username: data.username,
        securityScan: data.securityScan ? {
          create: {
            riskLevel: data.securityScan.riskLevel,
            riskScore: data.securityScan.riskScore,
            flaggedKeywords: data.securityScan.flaggedKeywords
          }
        } : undefined
      },
      include: {
        securityScan: true,
        messages: {
          select: {
            id: true,
            text: true,
            createdAt: true
          }
        }
      }
    });
  }

  // Get file by ID with relations
  async getFileById(id: string): Promise<FileWithRelations | null> {
    return await prisma.file.findUnique({
      where: { id },
      include: {
        securityScan: true,
        messages: {
          select: {
            id: true,
            text: true,
            createdAt: true
          }
        }
      }
    });
  }

  // List files with filtering and pagination
  async listFiles(
    filters: FileFilterOptions,
    page: number = 1,
    pageSize: number = 10
  ): Promise<{
    data: FileWithRelations[];
    total: number;
  }> {
    const where = this.buildWhereClause(filters);

    const [files, total] = await Promise.all([
      prisma.file.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          securityScan: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.file.count({ where })
    ]);

    return { data: files, total };
  }

  // Update file status or security info
  async updateFile(id: string, data: UpdateFileDto): Promise<FileWithRelations> {
    return await prisma.file.update({
      where: { id },
      data: {
        status: data.status,
        securityScan: data.securityScan ? {
          upsert: {
            create: {
              riskLevel: data.securityScan.riskLevel,
              riskScore: data.securityScan.riskScore,
              flaggedKeywords: data.securityScan.flaggedKeywords
            },
            update: {
              riskLevel: data.securityScan.riskLevel,
              riskScore: data.securityScan.riskScore,
              flaggedKeywords: data.securityScan.flaggedKeywords
            }
          }
        } : undefined
      },
      include: {
        securityScan: true
      }
    });
  }

  // Delete file and related records
  async deleteFile(id: string): Promise<void> {
    await prisma.$transaction([
      prisma.securityScan.deleteMany({ where: { fileId: id } }),
      prisma.message.deleteMany({ where: { fileId: id } }),
      prisma.file.delete({ where: { id } })
    ]);
  }

  // Helper to build where clause from filters
  private buildWhereClause(filters: FileFilterOptions) {
    const where: any = {};

    if (filters.status) {
      where.status = Array.isArray(filters.status)
        ? { in: filters.status }
        : filters.status;
    }

    if (filters.riskLevel) {
      where.securityScan = {
        riskLevel: Array.isArray(filters.riskLevel)
          ? { in: filters.riskLevel }
          : filters.riskLevel
      };
    }

    if (filters.uploader) {
      where.uploader = filters.uploader;
    }

    if (filters.recipient) {
      where.recipient = filters.recipient;
    }

    if (filters.createdAfter || filters.createdBefore) {
      where.createdAt = {
        ...(filters.createdAfter && { gte: filters.createdAfter }),
        ...(filters.createdBefore && { lte: filters.createdBefore })
      };
    }

    if (filters.search) {
      where.filename = {
        contains: filters.search,
        mode: 'insensitive'
      };
    }

    return where;
  }
}