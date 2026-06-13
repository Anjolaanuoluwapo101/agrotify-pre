import { PlantVillageClient, PlantVillageError } from "@/plantvillage-llm";
import type { Crop, Disease, Prediction, Severity, SOP } from "@/types";
import { generateSOP } from "./deepseek-service";

export interface AnalysisResult {
  diagnosis: Disease;
  confidence: number;
  severity: Severity;
  predictions: Prediction[];
  analysis: string;
  sop?: SOP;
}

const DISEASE_CROP: Record<string, Crop> = {
  "Cassava Mosaic Disease": "Cassava",
  "Fall Armyworm": "Maize",
  "Tomato Leaf Miner": "Tomato",
  "Potassium Deficiency": "Tomato",
  "Northern Leaf Blight": "Maize",
};

function detectCrop(diagnosis: Disease): Crop {
  return DISEASE_CROP[diagnosis] ?? "Maize";
}

const ALL_DISEASES: Disease[] = [
  "Fall Armyworm", "Cassava Mosaic Disease", "Potassium Deficiency",
  "Tomato Leaf Miner", "Northern Leaf Blight", "Healthy",
];

class PlantVillageService {
  private client: PlantVillageClient | null = null;
  private sessionId: string | null = null;

  private getClient(): PlantVillageClient {
    if (!this.client) {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      this.client = new PlantVillageClient({
        baseUrl: `${origin}/api/v2`,
        credentials: "include",
      });
    }
    return this.client;
  }

  async ensureSession(): Promise<string> {
    if (this.sessionId) return this.sessionId;
    const c = this.getClient();
    this.sessionId = await c.createSession();
    return this.sessionId;
  }

  async analyzeCrop(file?: File): Promise<AnalysisResult> {
    const c = this.getClient();
    const sessionId = await this.ensureSession();

    const question = `What disease is affecting this crop? Describe what you see, the likely disease, how confident you are (as a number 0-100%), the severity level (low, moderate, high, critical), and what the farmer should do. Structure your response with clear bullet points.`;

    const text = await askText(c, sessionId, question, {
      responseLength: "medium",
      ...(file ? { file } : {}),
    });

    const result = parseResponse(text);

    const crop = detectCrop(result.diagnosis);
    const sop = await generateSOP(result.diagnosis, crop, text);

    return { ...result, sop };
  }

  async resetSession(): Promise<void> {
    this.sessionId = null;
  }
}

async function askText(
  client: PlantVillageClient,
  sessionId: string,
  question: string,
  options: { responseLength?: "short" | "medium" | "long"; file?: File },
): Promise<string> {
  const parts: string[] = [];
  await client.askStream(sessionId, question, options, (chunk) => {
    try {
      const parsed = JSON.parse(chunk);
      const text: unknown = parsed?.response?.response;
      if (typeof text === "string") {
        parts.push(text);
      }
    } catch {
      parts.push(chunk);
    }
  });
  return parts.join("");
}

function extractConfidence(text: string): number {
  const percent = text.match(/(\d+\.?\d*)\s*%/);
  if (percent) return Math.min(1, Number(percent[1]) / 100);

  const decimal = text.match(/\b(0\.\d{1,2})\b/);
  if (decimal) return Math.min(1, Number(decimal[1]));

  const high = /highly?\s+confiden|confiden[ct]\s+(is\s+)?high/i.test(text);
  const moderate = /moderately?\s+confiden|confiden[ct]\s+(is\s+)?moderate/i.test(text);
  const low = /low\s+confiden|confiden[ct]\s+(is\s+)?low/i.test(text);
  if (high) return 0.85;
  if (moderate) return 0.6;
  if (low) return 0.35;

  return 0.5;
}

function extractDiagnosis(text: string): Disease {
  const found = ALL_DISEASES.filter((d) => d !== "Healthy" && new RegExp(`\\b${d.replace(/[.*+?^${}()|[\]\\]/g, "\\$")}\\b`, "i").test(text));
  if (found.length > 0) return found[0];
  return "Healthy";
}

function extractSeverity(text: string, confidence: number): Severity {
  const sevs: Severity[] = ["critical", "high", "moderate", "low"];
  const found = sevs.find((s) => new RegExp(`\\b${s}\\b`, "i").test(text));
  if (found) return found;
  if (confidence >= 0.9) return "critical";
  if (confidence >= 0.75) return "high";
  if (confidence >= 0.55) return "moderate";
  return "low";
}

function parseResponse(response: string): AnalysisResult {
  const text = response.trim();
  const diagnosis = extractDiagnosis(text);
  const confidence = extractConfidence(text);
  const severity = extractSeverity(text, confidence);

  const others = ALL_DISEASES.filter((d) => d !== diagnosis);
  const predictions: Prediction[] = [
    { disease: diagnosis, confidence },
    ...others.slice(0, 2).map((d, i) => ({
      disease: d,
      confidence: +(confidence * (0.15 - i * 0.05)).toFixed(3),
    })),
  ];

  return { diagnosis, confidence, severity, predictions, analysis: text };
}

function fallbackResult(reason: string): AnalysisResult {
  const diagnosis: Disease = "Healthy";
  const confidence = 0.4;
  const severity: Severity = "low";
  const other = ALL_DISEASES.find((d) => d !== diagnosis) ?? diagnosis;
  return {
    diagnosis,
    confidence,
    severity,
    predictions: [
      { disease: diagnosis, confidence },
      { disease: other, confidence: 0.3 },
    ],
    analysis: `Could not complete AI analysis (${reason}). As a precaution, inspect your crops for any visible symptoms and consult your local agronomist.`,
  };
}

export const plantvillage = new PlantVillageService();
