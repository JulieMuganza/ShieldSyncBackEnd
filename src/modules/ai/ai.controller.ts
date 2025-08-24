import { Request, Response, NextFunction } from "express";
import { scanFile } from "./ai.service";

export const analyzeFileHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { contentBase64, mimeType } = req.body;

    if (!contentBase64 || !mimeType) {
      res.status(400).json({ message: "Missing file content or type" });
      return;
    }

    const buffer = Buffer.from(contentBase64, "base64");
    const result = await scanFile(buffer, mimeType);

    res.status(200).json({ message: "Analysis complete", ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Analysis failed", error: err });
  }
};
