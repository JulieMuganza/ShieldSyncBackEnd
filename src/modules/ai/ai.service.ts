import { extractText } from "./ai.utils";

export const scanFile = async (buffer: Buffer, mimeType: string) => {
  const content = await extractText(buffer, mimeType);

  const sensitiveKeywords = [
    "password",
    "api_key",
    "secret",
    "confidential",
    "credit card",
    "iban",
    "account number",
    "classified",
  ];

  const threats: string[] = [];

  for (const keyword of sensitiveKeywords) {
    if (content.toLowerCase().includes(keyword.toLowerCase())) {
      threats.push(keyword);
    }
  }

  const riskLevel =
    threats.length >= 3
      ? "HIGH"
      : threats.length === 2
      ? "MEDIUM"
      : threats.length === 1
      ? "LOW"
      : "NONE";

  return {
    riskLevel,
    threats,
    summary: content.slice(0, 300) + "...",
  };
};
