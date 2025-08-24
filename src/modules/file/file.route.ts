import express from 'express';
import { upload, scanFileForSensitiveData, handleFileUploadErrors } from './file.config';
import { FileService } from './file.service';
import { FileController } from './file.controller';
import { CustomRequest } from './file.config';

const router = express.Router();
const fileService = new FileService();
const fileController = new FileController(fileService);

// File upload route
router.post(
  '/',
  upload.single('file'),
  scanFileForSensitiveData,
  async (req: CustomRequest, res: express.Response, next: express.NextFunction) => {
    try {
      await fileController.createFile(req, res);
    } catch (error) {
      next(error);
    }
  }
);

// Get file by ID
router.get(
  '/:id',
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await fileController.getFile(req, res);
    } catch (error) {
      next(error);
    }
  }
);

// List files
router.get(
  '/',
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await fileController.listFiles(req, res);
    } catch (error) {
      next(error);
    }
  }
);

// Update file
router.put(
  '/:id',
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await fileController.updateFile(req, res);
    } catch (error) {
      next(error);
    }
  }
);

// Delete file
router.delete(
  '/:id',
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await fileController.deleteFile(req, res);
    } catch (error) {
      next(error);
    }
  }
);

// Error handling middleware
// router.use(handleFileUploadErrors);

export default router;