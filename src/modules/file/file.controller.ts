// file.controller.ts
import { Request, Response } from 'express';
import { FileService } from './file.service';
import {
  CreateFileDto,
  FileFilterOptions,
  UpdateFileDto,
  FileResponseDto,
  FileListResponseDto
} from './file.interface';
import { CustomRequest } from './file.config';

export class FileController {
  constructor(private fileService: FileService) { }

  // Use arrow functions to automatically bind 'this'
  createFile = async (req: CustomRequest, res: Response) => {
    try {
       

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      const fileId = `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9]/g, '-')}`;
      const isNotSafeFile = req.fileScanResult?.highestRiskLevel === 'NONE';
      const fileData: CreateFileDto = {
        ...req.body,
        filename: req.file.originalname,
        fileId: fileId,
        size: req.file.size,
        mimetype: req.file.mimetype,
        fileUrl: `${process.env.BACKEND_URL}${isNotSafeFile?'/uploads/':'/secure_uploads/'}${req.file.filename}`,
        securityScan: req.fileScanResult ? {
          riskLevel: req.fileScanResult.highestRiskLevel,
          riskScore: req.fileScanResult.riskScore,
          flaggedKeywords: req.fileScanResult.keywordsFound.map(k => k.keyword)
        } : undefined
      };
      const file = await this.fileService.createFile(fileData);

      const response: FileResponseDto = this.mapToFileResponseDto(file);
      res.status(201).json(response);
    } catch (error) {
      console.error('File creation error:', error);
      res.status(500).json({ error: 'Failed to create file' });
    }
  }

  getFile = async (req: Request, res: Response) => {
    try {
      const file = await this.fileService.getFileById(req.params.id);
      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }
      res.json(this.mapToFileResponseDto(file));
    } catch (error) {
      console.error('File retrieval error:', error);
      res.status(500).json({ error: 'Failed to get file' });
    }
  }

  listFiles = async (req: Request, res: Response) => {
    try {
      const filters: FileFilterOptions = this.parseQueryParams(req.query);
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      const result = await this.fileService.listFiles(filters);

      const response: FileListResponseDto = {
        data: result.data.map(file => this.mapToFileResponseDto(file)),
        pagination: {
          total: result.total,
          page,
          pageSize,
          // hasMore: result.hasMore
        }
      };

      res.json(response);
    } catch (error) {
      console.error('File listing error:', error);
      res.status(500).json({ error: 'Failed to list files' });
    }
  }

  updateFile = async (req: Request, res: Response) => {
    try {
      const updateData: UpdateFileDto = req.body;
      const file = await this.fileService.updateFile(req.params.id, updateData);
      res.json({
        id: file.id,
        status: file.status,
        updatedAt: file.updatedAt,
        ...(file.securityScan && {
          securityInfo: { riskLevel: file.securityScan.riskLevel }
        })
      });
    } catch (error) {
      console.error('File update error:', error);
      res.status(500).json({ error: 'Failed to update file' });
    }
  }

  deleteFile = async (req: Request, res: Response) => {
    try {
      await this.fileService.deleteFile(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('File deletion error:', error);
      res.status(500).json({ error: 'Failed to delete file' });
    }
  }

  private mapToFileResponseDto(file: any): FileResponseDto {

   
    return {
      id: file.id,
      filename: file.filename,
      fileUrl: file.status === 'Flagged' ? null : file.fileUrl,
      size: file.size,
      mimetype: file.mimetype,
      status: file.status,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
      uploader: file.uploader,
      recipient: file.recipient,
      ...(file.securityScan && {
        securityInfo: {
          riskLevel: file.securityScan.riskLevel,
          ...(file.status !== 'Flagged' && {
            flaggedKeywords: file.securityScan.flaggedKeywords
          })
        }
      }),
      ...(file.status === 'Flagged' && {
        warning: 'This file contains sensitive content and access is restricted'
      })
    };
  }

  private parseQueryParams(query: any): FileFilterOptions {
    return {
      ...query,
      status: query.status && (Array.isArray(query.status) ? query.status : [query.status]),
      riskLevel: query.riskLevel && (Array.isArray(query.riskLevel) ? query.riskLevel : [query.riskLevel])
    };
  }
}