# Agrotify — Site Mapping & UX Flow

## Route Tree

```
/                           → Landing page (index.tsx)
├── /login                  → Authentication (login.tsx)
├── /dashboard              → Farmer dashboard (dashboard.tsx)
├── /scan                   → Run diagnosis (scan.tsx)
├── /queue                  → Pending sync queue (queue.tsx)
├── /treatments             → Treatment library (treatments.tsx)
├── /alerts                 → Disease alerts (alerts.tsx)
├── /expert
│   ├── /dashboard          → Expert review queue (expert.dashboard.tsx)
│   └── /review/$id         → Single scan review (expert.review.$id.tsx)
└── /admin
    ├── /dashboard          → Command center (admin.dashboard.tsx)
    ├── /heatmap            → Outbreak heatmap (admin.heatmap.tsx)
    └── /analytics          → Regional analytics (admin.analytics.tsx)
```

## Role-Based Navigation

### Guest (unauthenticated)
```
/       → Landing page with CTA to /login
/login  → Sign in / Sign up form
```

### Farmer
```
/dashboard   → Recent scans, recent alerts summary
/scan        → Take/upload photo → AI diagnosis → result + save
/queue       → View scans pending sync, retry failed, sync all
/treatments  → Browse treatment guides by disease/crop
/alerts      → Regional disease outbreak alerts
```

### Expert (Agronomist)
```
/expert/dashboard    → List of scans flagged for review (confidence < 70%)
/expert/review/$id   → Single scan detail: override diagnosis, add notes, resolve
```

### Admin (Government)
```
/admin/dashboard  → Command center: alerts overview, region stats summary
/admin/heatmap    → Geographic outbreak heatmap of all scans
/admin/analytics  → Regional statistics, trend charts, disease breakdown
```

## Data Flow

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────────┐
│  User       │────>│  Scan Page       │────>│  PlantVillage LLM    │
│  takes      │     │  (/scan)         │     │  (AI inference)      │
│  photo      │     │  - select file   │     │  - analyzeCrop(file) │
└─────────────┘     │  - run diagnosis │     │  - returns diagnosis │
                    └────────┬─────────┘     └──────────┬───────────┘
                             │                          │
                             ▼                          ▼
                    ┌─────────────────────────────────────────┐
                    │  Scan Result                             │
                    │  - diagnosis, confidence, severity       │
                    │  - predictions breakdown                 │
                    │  - AI analysis text (formatted)          │
                    │  - auto-detect crop from diagnosis       │
                    └──────────┬──────────────────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Supabase            │
                    │  - scans table       │
                    │  - storage (signed   │
                    │    URL, 7-day expiry)│
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │  React Query Cache  │
                    │  - deduplicates     │
                    │    across routes    │
                    └────────────────────┘
```

## Auth Flow

```
1. User visits /login
2. Signs in via Supabase Auth (email/password)
3. onAuthStateChange fires SIGNED_IN:
   a. Fetches profile from profiles table
   b. Updates singleton auth state
   c. Notifies all useAuth() consumers
4. AppLayout reads user.role → renders appropriate nav
5. Guard: if !user → redirect to /login
          if wrong role → redirect to /login with toast
```

## Key Components

| Component | File | Purpose |
|-----------|------|---------|
| AppLayout | `src/components/AppLayout.tsx` | Wraps all authenticated routes: sidebar nav, header, role gating |
| Sidebar   | shadcn/ui sidebar | Collapsible sidebar with role-based nav items |

## Data Layer

| Hook | Source | Key |
|------|--------|-----|
| useAuth | Singleton + useState | N/A (module-level) |
| useScans | React Query | `["scans", user?.id]` |
| useAlerts | React Query | `["alerts"]` |
| useTreatments | React Query | `["treatments"]` |
| useRegionStats | React Query | `["region_stats"]` |

## Supabase Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| profiles | User profiles | id (→ auth.users), name, role, region |
| scans | Disease scan records | id, farmer_id (→ profiles), diagnosis, severity, image_url, predictions |
| alerts | Disease outbreak alerts | id, title, region, severity, message |
| treatments | Treatment guides | id, disease, crop, steps, inputs, cost_ngn |
| region_stats | Regional statistics | id, region, cases, trend, top_disease, risk_score |
| storage.objects | Scan images | bucket: scan-images, path: {userId}/{uuid}.{ext} |

## Storage Strategy

- Bucket: `scan-images` (private, not public)
- Upload → `createSignedUrl(path, 7 days)` → store signed URL in `scans.image_url`
- Signed URLs include proper CORS headers (avoids ERR_BLOCKED_BY_ORB)
- RLS: authenticated users can upload; users read own files, experts/admins read all
