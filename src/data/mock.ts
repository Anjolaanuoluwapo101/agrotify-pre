import type { Alert, Crop, Disease, RegionStat, Scan, Severity, Treatment, User } from "@/types";

export const DEMO_USERS: Record<string, User> = {
  farmer: {
    id: "u-farmer-01",
    name: "Aisha Bello",
    role: "farmer",
    region: "Kano — Dawakin Tofa",
  },
  expert: {
    id: "u-expert-01",
    name: "Dr. Chinedu Okafor",
    role: "expert",
    region: "Enugu Agronomy Hub",
  },
  admin: {
    id: "u-admin-01",
    name: "Tunde Adebayo",
    role: "admin",
    region: "FMARD — Abuja",
  },
};

const FARMERS = [
  { name: "Aisha Bello", region: "Kano" },
  { name: "Chinedu Okafor", region: "Enugu" },
  { name: "Tunde Adebayo", region: "Ogun" },
  { name: "Fatima Sani", region: "Kaduna" },
  { name: "Emeka Nwosu", region: "Anambra" },
  { name: "Hauwa Mohammed", region: "Borno" },
  { name: "Yusuf Garba", region: "Sokoto" },
  { name: "Ngozi Eze", region: "Imo" },
];

const CROP_DISEASE: Record<Crop, Disease[]> = {
  Cassava: ["Cassava Mosaic Disease", "Healthy"],
  Maize: ["Fall Armyworm", "Northern Leaf Blight", "Healthy"],
  Tomato: ["Tomato Leaf Miner", "Potassium Deficiency", "Healthy"],
  Rice: ["Northern Leaf Blight", "Healthy"],
  Yam: ["Potassium Deficiency", "Healthy"],
};

const COLORS = ["#2E6F40", "#5A8A4B", "#A4B96A", "#DFAE43", "#C97B3D", "#7B5E3B"];

const sevFor = (c: number): Severity =>
  c < 0.55 ? "low" : c < 0.75 ? "moderate" : c < 0.9 ? "high" : "critical";

const mkPredictions = (primary: Disease, conf: number): { disease: Disease; confidence: number }[] => {
  const others: Disease[] = (
    ["Fall Armyworm", "Cassava Mosaic Disease", "Tomato Leaf Miner", "Northern Leaf Blight", "Potassium Deficiency"] as Disease[]
  ).filter((d) => d !== primary);
  const second = others[Math.floor(Math.random() * others.length)];
  const third = others.filter((d) => d !== second)[Math.floor(Math.random() * (others.length - 1))];
  const remain = 1 - conf;
  return [
    { disease: primary, confidence: conf },
    { disease: second, confidence: +(remain * 0.65).toFixed(3) },
    { disease: third, confidence: +(remain * 0.35).toFixed(3) },
  ];
};

let seed = 1;
const rand = (): number => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export const generateMockScans = (n: number): Scan[] => {
  const crops: Crop[] = ["Cassava", "Maize", "Tomato", "Rice", "Yam"];
  const out: Scan[] = [];
  for (let i = 0; i < n; i++) {
    const farmer = FARMERS[Math.floor(rand() * FARMERS.length)];
    const crop = crops[Math.floor(rand() * crops.length)];
    const diseases = CROP_DISEASE[crop];
    const dis = diseases[Math.floor(rand() * diseases.length)];
    const conf = +(0.45 + rand() * 0.54).toFixed(3);
    const sync: Scan["syncStatus"] = rand() > 0.85 ? "queued" : rand() > 0.95 ? "failed" : "synced";
    const status: Scan["status"] =
      conf < 0.7 ? "needs_review" : rand() > 0.7 ? "resolved" : "diagnosed";
    const minutesAgo = Math.floor(rand() * 60 * 72);
    out.push({
      id: `scan-${1000 + i}`,
      farmerId: `u-${i}`,
      farmerName: farmer.name,
      region: farmer.region,
      crop,
      capturedAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      gps: { lat: 9 + rand() * 4, lng: 5 + rand() * 5 },
      imageColor: COLORS[Math.floor(rand() * COLORS.length)],
      predictions: mkPredictions(dis, conf),
      topConfidence: conf,
      diagnosis: dis,
      severity: sevFor(conf),
      syncStatus: sync,
      status,
    });
  }
  return out;
};

export const MOCK_SCANS: Scan[] = generateMockScans(28);

export const MOCK_ALERTS: Alert[] = [
  {
    id: "a1",
    title: "Fall Armyworm outbreak forecast",
    region: "Kaduna North",
    severity: "high",
    createdAt: new Date(Date.now() - 36e5).toISOString(),
    message: "Humidity + temperature pattern matches 2023 outbreak signature. Scout maize fields within 72 hours.",
    predicted: true,
  },
  {
    id: "a2",
    title: "Cassava Mosaic spread detected",
    region: "Enugu — Nsukka",
    severity: "moderate",
    createdAt: new Date(Date.now() - 10 * 36e5).toISOString(),
    message: "12 confirmed cases clustered within 8km. Advisory issued to local extension officers.",
    predicted: false,
  },
  {
    id: "a3",
    title: "Tomato Leaf Miner risk rising",
    region: "Kano — Dawakin Tofa",
    severity: "moderate",
    createdAt: new Date(Date.now() - 26 * 36e5).toISOString(),
    message: "Pheromone trap counts up 38% week-over-week. Begin preventative treatment.",
    predicted: true,
  },
  {
    id: "a4",
    title: "Northern Leaf Blight cluster",
    region: "Ogun — Abeokuta",
    severity: "critical",
    createdAt: new Date(Date.now() - 2 * 36e5).toISOString(),
    message: "Severity index 9.1. Immediate fungicide rotation recommended; experts dispatched.",
    predicted: false,
  },
];

export const MOCK_TREATMENTS: Treatment[] = [
  {
    id: "t-faw",
    disease: "Fall Armyworm",
    crop: "Maize",
    steps: [
      "Scout 5 plants per row across 10 rows; record larvae count.",
      "Apply Emamectin Benzoate 5% SG at 0.4g per 10L water in early morning.",
      "Re-scan affected zone after 5 days to confirm efficacy.",
    ],
    inputs: ["Emamectin Benzoate 5% SG", "Knapsack sprayer", "PPE kit"],
    costNGN: 4200,
  },
  {
    id: "t-cmd",
    disease: "Cassava Mosaic Disease",
    crop: "Cassava",
    steps: [
      "Uproot and burn all symptomatic plants — do not compost.",
      "Replant gaps with TME 419 or NR 8082 resistant cuttings.",
      "Control whitefly vector with neem-based foliar spray weekly.",
    ],
    inputs: ["Resistant cuttings (TME 419)", "Neem oil concentrate", "Hand fork"],
    costNGN: 7800,
  },
  {
    id: "t-tlm",
    disease: "Tomato Leaf Miner",
    crop: "Tomato",
    steps: [
      "Install pheromone traps at 25 per hectare.",
      "Apply Spinosad 45% SC at 0.3 ml/L; rotate with Bacillus thuringiensis after 7 days.",
      "Remove and destroy mined leaves at base of plant.",
    ],
    inputs: ["Pheromone lures", "Spinosad 45% SC", "Bt biopesticide"],
    costNGN: 5400,
  },
  {
    id: "t-pk",
    disease: "Potassium Deficiency",
    crop: "Tomato",
    steps: [
      "Soil test confirmation — target 0.3 cmol/kg K minimum.",
      "Apply Muriate of Potash at 80kg/ha; split-dose at flowering and fruiting.",
      "Mulch with organic matter to improve cation retention.",
    ],
    inputs: ["Muriate of Potash (60% K2O)", "Soil test kit", "Organic mulch"],
    costNGN: 6200,
  },
  {
    id: "t-nlb",
    disease: "Northern Leaf Blight",
    crop: "Maize",
    steps: [
      "Apply Mancozeb 75% WP at 2.5g/L at first lesion appearance.",
      "Rotate to Azoxystrobin after 10 days to prevent resistance.",
      "Plan crop rotation with legumes for next season.",
    ],
    inputs: ["Mancozeb 75% WP", "Azoxystrobin 25% SC", "Sprayer"],
    costNGN: 5100,
  },
];

export const REGION_STATS: RegionStat[] = [
  { region: "Kano", cases: 142, trend: +18, topDisease: "Tomato Leaf Miner", riskScore: 78 },
  { region: "Kaduna", cases: 121, trend: +24, topDisease: "Fall Armyworm", riskScore: 84 },
  { region: "Enugu", cases: 98, trend: -6, topDisease: "Cassava Mosaic Disease", riskScore: 62 },
  { region: "Ogun", cases: 87, trend: +12, topDisease: "Northern Leaf Blight", riskScore: 71 },
  { region: "Anambra", cases: 64, trend: -3, topDisease: "Cassava Mosaic Disease", riskScore: 48 },
  { region: "Borno", cases: 53, trend: +9, topDisease: "Fall Armyworm", riskScore: 55 },
  { region: "Sokoto", cases: 41, trend: -11, topDisease: "Potassium Deficiency", riskScore: 38 },
  { region: "Imo", cases: 36, trend: +4, topDisease: "Cassava Mosaic Disease", riskScore: 42 },
];

export const TREND_30D: { day: string; cases: number; resolved: number }[] = Array.from(
  { length: 30 },
  (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    const base = 30 + Math.sin(i / 3) * 10 + i * 0.6;
    return {
      day: d.toLocaleDateString("en", { month: "short", day: "numeric" }),
      cases: Math.round(base + Math.random() * 8),
      resolved: Math.round(base * 0.7 + Math.random() * 6),
    };
  },
);

export const DISEASE_BREAKDOWN = [
  { name: "Fall Armyworm", value: 31 },
  { name: "Cassava Mosaic", value: 26 },
  { name: "Tomato Leaf Miner", value: 18 },
  { name: "Northern Leaf Blight", value: 14 },
  { name: "Potassium Deficiency", value: 11 },
];
