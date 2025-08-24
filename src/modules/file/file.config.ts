import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

// Configure directories
const uploadDir = path.join(process.cwd(), 'uploads');
const secureDir = path.join(process.cwd(), 'secure_uploads');
const tempDir = path.join(process.cwd(), 'temp_uploads');

// Create directories if they don't exist
[uploadDir, secureDir, tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    if (dir === secureDir) {
      fs.chmodSync(dir, 0o700);
    } else {
      fs.chmodSync(dir, 0o755);
    }
  }
});

// Enhanced keyword database with categories
const SENSITIVE_KEYWORDS = {
  HIGH: [
    "account number", "iban", "swift code", "routing number",
    "social security", "ssn", "tax id", "passport number",
    "credit card", "debit card", "card number", "cvv",
    "pin code", "password", "security answer", "mother's maiden name"
  ],
  MEDIUM: [
    "bic", "sort code", "aba number", "account holder",
    "driver license", "national id", "expiry date",
    "bank statement", "transaction history", "one-time password", "otp",
    "aml", "anti-money laundering", "kyc", "know your customer",
    "pep", "politically exposed", "sanction", "embargo"
  ],
  LOW: [
    "account name", "ein", "pan", "2fa code",
    "swift message", "mt103", "mt202", "balance"
  ]
};

interface ScanResult {
  keywordsFound: { keyword: string; riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' }[];
  highestRiskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  riskScore: number;
}

export interface CustomRequest extends Request {
  fileScanResult?: ScanResult;
  file?: Express.Multer.File & {
    path?: string;
    riskStatus?: 'CLEAN' | 'FLAGGED' | 'QUARANTINED';
  };
}

const scanBufferForKeywords = (content: string): ScanResult => {
  const results: ScanResult = {
    keywordsFound: [],
    highestRiskLevel: 'NONE',
    riskScore: 0
  };

  (Object.entries(SENSITIVE_KEYWORDS) as ['HIGH' | 'MEDIUM' | 'LOW', string[]][]).forEach(([level, keywords]) => {
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'gi');
      if (regex.test(content.toLowerCase())) {
        results.keywordsFound.push({ keyword, riskLevel: level });

        if (level === 'HIGH') {
          results.highestRiskLevel = 'HIGH';
          results.riskScore += 3;
        } else if (level === 'MEDIUM' && results.highestRiskLevel !== 'HIGH') {
          results.highestRiskLevel = 'MEDIUM';
          results.riskScore += 2;
        } else if (level === 'LOW' && results.highestRiskLevel === 'NONE') {
          results.highestRiskLevel = 'LOW';
          results.riskScore += 1;
        }
      }
    });
  });

  return results;
};

const extractTextFromFile = async (file: Express.Multer.File): Promise<string> => {
  const filePath = file.path;

  try {
    switch (file.mimetype) {
      case 'application/pdf':
        const pdfData = await pdfParse(fs.readFileSync(filePath));
        return pdfData.text;

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        const docxResult = await mammoth.extractRawText({ path: filePath });
        return docxResult.value;

      case 'text/plain':
        return fs.readFileSync(filePath, 'utf-8');

      case 'image/jpeg':
      case 'image/png':
        return '';

      default:
        return '';
    }
  } catch (error) {
    console.error(`Error extracting text from ${file.mimetype}:`, error);
    return '';
  }
};

// Configure Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, PNG, TXT, and DOCX files are allowed.'));
    }
  }
});

export const scanFileForSensitiveData = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.file) {
    return next();
  }

  try {
    // Extract text content based on file type
    const textContent = await extractTextFromFile(req.file);

    // Skip scanning for empty content (like images)
    if (!textContent) {
      req.file.riskStatus = 'CLEAN';
      const finalPath = path.join(uploadDir, path.basename(req.file.path));
      fs.renameSync(req.file.path, finalPath);
      req.file.path = finalPath;
      return next();
    }

    // Scan extracted text for sensitive keywords
    const scanResult = scanBufferForKeywords(textContent);
    req.fileScanResult = scanResult;

    // Determine final destination based on scan results
    let finalDir = uploadDir;
    if (scanResult.highestRiskLevel === 'HIGH') {
      req.file.riskStatus = 'FLAGGED';
      finalDir = secureDir;
    } else if (scanResult.highestRiskLevel === 'MEDIUM') {
      req.file.riskStatus = 'FLAGGED';
      finalDir = secureDir;
    } else {
      req.file.riskStatus = 'CLEAN';
    }

    // Move file to appropriate directory
    const finalPath = path.join(finalDir, path.basename(req.file.path));
    fs.renameSync(req.file.path, finalPath);
    req.file.path = finalPath;

    // Log the action
    console.log(`File ${req.file.originalname} processed with status ${req.file.riskStatus}`,
      scanResult.keywordsFound.length > 0 ?
        `(Found keywords: ${scanResult.keywordsFound.map(k => k.keyword).join(', ')})` : '');

    next();
  } catch (error) {
    // Clean up temp file if error occurs
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    req.file!.riskStatus = 'QUARANTINED';
    console.error('File scanning error:', error);
    next(error);
  }
};

export const handleFileUploadErrors = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File too large',
        message: 'Maximum file size is 10MB'
      });
    }
    return res.status(400).json({
      error: 'File upload failed',
      message: err.message
    });
  } else if (err) {
    return res.status(500).json({
      error: 'File processing failed',
      message: err.message
    });
  }
  next();
};

// Optional: Cleanup function for temp files
export const cleanupTempFiles = () => {
  fs.readdir(tempDir, (err, files) => {
    if (err) return;

    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    files.forEach(file => {
      const filePath = path.join(tempDir, file);
      const stat = fs.statSync(filePath);

      if (now - stat.mtimeMs > oneHour) {
        fs.unlinkSync(filePath);
      }
    });
  });
};

// Run cleanup every hour
setInterval(cleanupTempFiles, 60 * 60 * 1000);