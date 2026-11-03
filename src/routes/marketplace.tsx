import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Search, Store, Star, MapPin, Package, ShieldCheck,
  AlertTriangle, ShoppingCart, Filter, Wheat, FlaskConical,
  Bug, Wrench, Tractor,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LISTINGS } from "@/lib/marketplace-data";
import type { MarketplaceListing } from "@/types";

export const Route = createFileRoute("/marketplace")({
  component: MarketplacePage,
  head: () => ({ meta: [{ title: "Marketplace · Agrotify" }] }),
});

const CATEGORIES = [
  { key: "all", label: "All", icon: Store },
  { key: "seed", label: "Seeds", icon: Wheat },
  { key: "fertilizer", label: "Fertilizers", icon: FlaskConical },
  { key: "pesticide", label: "Pesticides", icon: Bug },
  { key: "tool", label: "Tools", icon: Wrench },
  { key: "equipment", label: "Equipment", icon: Tractor },
] as const;

const CAT_ICONS: Record<string, typeof Store> = {
  seed: Wheat, fertilizer: FlaskConical, pesticide: Bug, tool: Wrench, equipment: Tractor,
};

function formatNaira(n: number): string {
  return "₦" + n.toLocaleString();
}

function PriceTag({ price }: { price: number }) {
  if (price >= 100_000) {
    return <span className="text-xs font-semibold tabular-nums">{formatNaira(price)}</span>;
  }
  return <span className="text-xs font-semibold tabular-nums">{formatNaira(price)}</span>;
}

function MarketplacePage() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = LISTINGS;
    if (category !== "all") list = list.filter((l) => l.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.vendor.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q),
      );
    }
    return list.sort((a, b) => (a.featured === b.featured ? 0 : a.featured ? -1 : 1));
  }, [category, search]);

  const stats = useMemo(() => {
    const total = LISTINGS.length;
    const vendors = new Set(LISTINGS.map((l) => l.vendor)).size;
    const inStock = LISTINGS.filter((l) => l.inStock).length;
    return { total, vendors, inStock };
  }, []);

  return (
    <AppLayout allow={["farmer", "expert", "admin"]} title="Marketplace" subtitle="Farm inputs at fair prices">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card className="rounded-2xl shadow-soft">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Listings</p>
              <p className="text-lg font-semibold tabular-nums">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-soft">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent-foreground">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Suppliers</p>
              <p className="text-lg font-semibold tabular-nums">{stats.vendors}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-soft">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">In stock</p>
              <p className="text-lg font-semibold tabular-nums">{stats.inStock}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products, vendors…"
            className="rounded-xl pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.key;
            const Icon = cat.icon;
            return (
              <button
                key={cat.key}
                onClick={() => setCategory(cat.key)}
                className={
                  `flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ` +
                  (active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80")
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Search className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium">No products found</p>
            <p className="mt-1 text-xs text-muted-foreground">Try a different search or category.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, i) => (
              <ProductCard key={item.id} item={item} index={i} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </AppLayout>
  );
}

function ProductCard({ item, index }: { item: MarketplaceListing; index: number }) {
  const CategoryIcon = CAT_ICONS[item.category] ?? Package;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ delay: index * 0.03 }}
    >
      <Card className="group overflow-hidden rounded-2xl shadow-soft transition-shadow hover:shadow-md">
        <div className="relative flex h-36 items-center justify-center" style={{ backgroundColor: item.imageColor }}>
          <CategoryIcon className="h-12 w-12 text-white/40" />
          {item.featured && (
            <Badge className="absolute left-3 top-3 rounded-md bg-primary/90 text-[10px] font-semibold text-primary-foreground shadow">
              Featured
            </Badge>
          )}
          {!item.inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Badge variant="secondary" className="rounded-md text-xs font-semibold">
                <AlertTriangle className="mr-1 h-3 w-3" /> Out of stock
              </Badge>
            </div>
          )}
        </div>
        <CardContent className="space-y-2.5 p-4">
          <div>
            <p className="text-sm font-semibold leading-tight">{item.title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
              <Store className="h-3 w-3" /> {item.vendor}
            </p>
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-foreground/70">{item.description}</p>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold tabular-nums text-primary">{formatNaira(item.price)}</span>
            <div className="flex items-center gap-1 text-[11px]">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="font-medium">{item.rating}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {item.region}
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span className="capitalize">{item.category}</span>
            <span className="text-muted-foreground/40">·</span>
            <span>per {item.unit}</span>
            {item.crop && (
              <>
                <span className="text-muted-foreground/40">·</span>
                <span>{item.crop}</span>
              </>
            )}
          </div>
          <Button
            size="sm"
            className="w-full rounded-xl"
            disabled={!item.inStock}
            onClick={() => {
              const el = document.getElementById("toast-area");
              if (el) {
                import("sonner").then(({ toast }) =>
                  toast.success("Added to cart", { description: item.title })
                );
              }
            }}
          >
            <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
            {item.inStock ? "Add to cart" : "Notify me"}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
