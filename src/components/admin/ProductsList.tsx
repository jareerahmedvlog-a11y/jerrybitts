"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FoodImage } from "@/components/menu/FoodImage";
import { CubeIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";
import { api, useApi } from "@/lib/admin-client";
import { formatPKR } from "@/lib/format";
import { EmptyState, inputCls, Notice, PageHeader } from "./ui";

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryId: string;
  category: { id: string; name: string };
  price: number | null;
  promoPrice: number | null;
  promoActive: boolean;
  promoLabel: string | null;
  promoStartsAt: string | null;
  promoEndsAt: string | null;
  badge: string | null;
  dealNote: string | null;
  ingredients: string[];
  imageUrl: string | null;
  modelUrl: string | null;
  model3dEnabled: boolean;
  animationEnabled: boolean;
  builtinModel: "NONE" | "BURGER" | "ROLL" | "PIZZA" | "TIKKA";
  available: boolean;
  active: boolean;
  featured: boolean;
  sortOrder: number;
  adminNote: string | null;
  options: { id: string; name: string; description: string | null; price: number; active: boolean; sortOrder: number }[];
  _count?: { dealItems: number; orderItems: number };
};

export function productPayload(p: AdminProduct) {
  return {
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.categoryId,
    price: p.price,
    promoPrice: p.promoPrice,
    promoActive: p.promoActive,
    promoLabel: p.promoLabel,
    promoStartsAt: p.promoStartsAt,
    promoEndsAt: p.promoEndsAt,
    badge: p.badge,
    dealNote: p.dealNote,
    ingredients: p.ingredients,
    imageUrl: p.imageUrl,
    modelUrl: p.modelUrl,
    model3dEnabled: p.model3dEnabled,
    animationEnabled: p.animationEnabled,
    builtinModel: p.builtinModel,
    available: p.available,
    active: p.active,
    featured: p.featured,
    sortOrder: p.sortOrder,
    adminNote: p.adminNote,
    options: p.options.map((o) => ({ id: o.id, name: o.name, description: o.description, price: o.price, active: o.active, sortOrder: o.sortOrder })),
  };
}

export function ProductsList() {
  const { data, error, setData } = useApi<{ products: AdminProduct[] }>("/api/admin/products");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    data?.products.forEach((p) => map.set(p.category.id, p.category.name));
    return [...map.entries()];
  }, [data]);

  const list = (data?.products ?? []).filter(
    (p) => (!cat || p.categoryId === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())),
  );

  async function toggle(p: AdminProduct, field: "available" | "active" | "featured") {
    const next = { ...p, [field]: !p[field] };
    setData((d) => (d ? { products: d.products.map((x) => (x.id === p.id ? next : x)) } : d));
    try {
      await api(`/api/admin/products/${p.id}`, { method: "PATCH", json: productPayload(next) });
    } catch (e) {
      setData((d) => (d ? { products: d.products.map((x) => (x.id === p.id ? p : x)) } : d));
      setMsg(e instanceof Error ? e.message : "Update failed");
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Every change here appears on the website immediately: prices, photos, 3D models and availability."
        actions={
          <Link href="/admin/products/new" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white">
            <PlusIcon size={16} /> Add product
          </Link>
        }
      />
      {msg && (
        <div className="mb-4">
          <Notice tone="error">{msg}</Notice>
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className={`${inputCls} !pl-10`} placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className={`${inputCls} sm:max-w-60`} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      {!data ? (
        <div className="h-64 animate-pulse rounded-3xl bg-white/70" />
      ) : list.length === 0 ? (
        <EmptyState title="No products found" />
      ) : (
        <ul className="grid gap-3">
          {list.map((p) => {
            const priceText =
              p.options.length > 0
                ? `${p.options.length} options from ${formatPKR(Math.min(...p.options.map((o) => o.price)))}`
                : p.price == null
                  ? "Deals only (no single price)"
                  : formatPKR(p.price);
            return (
              <li key={p.id} className={`flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:flex-row sm:items-center ${!p.active ? "opacity-60" : ""}`}>
                <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <FoodImage src={p.imageUrl} alt={p.name} label=" " className="size-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">
                      {p.name}
                      {(p.modelUrl || p.builtinModel !== "NONE") && p.model3dEnabled && (
                        <span className="ml-2 inline-flex translate-y-0.5 text-brand-blue" title={p.modelUrl ? "Uploaded 3D model" : "Built-in 3D model"}>
                          <CubeIcon size={16} />
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink/50">
                      {p.category.name} · {priceText}
                      {p.promoActive && p.promoPrice != null && <span className="font-bold text-brand-red"> · Promo {formatPKR(p.promoPrice)}</span>}
                    </p>
                    {p.adminNote && <p className="mt-1 line-clamp-1 text-xs font-semibold text-amber-700">Note: {p.adminNote}</p>}
                  </div>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  {(["active", "available", "featured"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => toggle(p, f)}
                      className={`rounded-full px-3 py-1.5 text-xs font-extrabold ring-1 transition ${
                        p[f] ? "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30" : "bg-ink/[0.03] text-ink/40 ring-black/10"
                      }`}
                    >
                      {f === "active" ? (p.active ? "Visible" : "Hidden") : f === "available" ? (p.available ? "In stock" : "Sold out") : p.featured ? "Featured" : "Not featured"}
                    </button>
                  ))}
                  <Link href={`/admin/products/${p.id}`} className="rounded-full px-3 py-1.5 text-xs font-extrabold text-brand-red hover:bg-brand-red/10">
                    Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}