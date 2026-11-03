export type Role = "farmer" | "expert" | "admin";

export interface User {
  id: string;
  name: string;
  role: Role;
  region: string;
  avatar?: string;
}

export type Crop = "Cassava" | "Maize" | "Tomato" | "Rice" | "Yam";

export type Disease =
  | "Fall Armyworm"
  | "Cassava Mosaic Disease"
  | "Potassium Deficiency"
  | "Tomato Leaf Miner"
  | "Northern Leaf Blight"
  | "Healthy";

export type Severity = "low" | "moderate" | "high" | "critical";
export type SyncStatus = "queued" | "syncing" | "synced" | "failed";
export type ScanStatus = "diagnosed" | "needs_review" | "resolved";

export interface Prediction {
  disease: Disease;
  confidence: number; // 0-1
}

export interface Scan {
  id: string;
  farmerId: string;
  farmerName: string;
  region: string;
  crop: Crop;
  capturedAt: string;
  gps: { lat: number; lng: number };
  imageColor: string;
  imageUrl?: string;
  predictions: Prediction[];
  topConfidence: number;
  diagnosis: Disease;
  severity: Severity;
  syncStatus: SyncStatus;
  status: ScanStatus;
  expertNotes?: string;
  aiAnalysis?: string;
  sop?: SOP;
}

export interface Alert {
  id: string;
  title: string;
  region: string;
  severity: Severity;
  createdAt: string;
  message: string;
  predicted: boolean;
}

export interface Treatment {
  id: string;
  disease: Disease;
  crop: Crop;
  steps: string[];
  inputs: string[];
  costNGN: number;
}

export interface SOP {
  protection: string;
  assessment: string;
  containment: string;
  procurement: string;
  methodology: string;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  category: "seed" | "fertilizer" | "pesticide" | "tool" | "equipment";
  price: number;
  currency: "NGN";
  imageColor: string;
  vendor: string;
  region: string;
  rating: number;
  crop?: Crop;
  inStock: boolean;
  featured: boolean;
  unit: string;
  createdAt: string;
}

export interface RegionStat {
  region: string;
  cases: number;
  trend: number; // +/- %
  topDisease: Disease;
  riskScore: number; // 0-100
}
