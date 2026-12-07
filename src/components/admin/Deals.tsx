"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FoodImage } from "@/components/menu/FoodImage";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { api, ApiError, fromLocalInput, toLocalInput, useApi } from "@/lib/admin-client";
import { formatDateTime, formatPKR } from "@/lib/format";
import { Button, Card, EmptyState, Field, inputCls, MediaUpload, Notice, PageHeader, Toggle } from "./ui";

type DealRow = {
  id: string;
  type: "BUNDLE" | "BOGO";
  title: string;
  badge: string | null;
  price: number | null;
  imageUrl: string | null;
  active: boolean;
  featured: boolean;
  startsAt: string | null;
  endsAt: string | null;
  category: { id: string; name: string } | null;
  items: { quantity: number; product: { id: string; name: string; price: number | null } }[];
  _count: { orderItems: number };
};

function dealState(d: DealRow) {
  const now = Date.now();
  if (!d.active) return { label: "Disabled", cls: "bg-ink/10 text-ink/60" };
  if (d.startsAt && new Date(d.startsAt).getTime() > now) return { label: "Scheduled", cls: "bg-brand-blue/15 text-brand-blue-deep" };
  if (d.endsAt && new Date(d.endsAt).getTime() < now) return { label: "Expired", cls: "bg-amber-500/15 text-amber-800" };
  return { label: "Live", cls: "bg-emerald-500/15 text-emerald-700" };
}

export function DealsList() {
  const { data } = useApi<{ deals: DealRow[] }>("/api/admin/deals");
  return (
    <>
      <PageHeader
        title="Deals & promotions"
        description="Bundles have their own price. Buy One Get One deals apply automatically to the product. Expired or disabled deals stop affecting prices immediately."
        actions={
          <Link href="/admin/deals/new" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white">
            <PlusIcon size={16} /> New deal
          </Link>
        }
      />
      {!data ? (
        <div className="h-48 animate-pulse rounded-3xl bg-white/70" />
      ) : data.deals.length === 0 ? (
        <EmptyState title="No deals yet" />
      ) : (
        <ul className="grid gap-3">
          {data.deals.map((d) => {
            const st = dealState(d);
            return (
              <li key={d.id}>
                <Link href={`/admin/deals/${d.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:ring-black/20">
                  <FoodImage src={d.imageUrl} alt={d.title} label=" " className="size-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">
                      {d.title} {d.featured && <span className="chip ml-1 bg-ink text-white">Featured</span>}
                    </p>
                    <p className="text-xs text-ink/50">
                      {d.type === "BOGO" ? "Buy One Get One" : "Bundle"} · {d.items.map((i) => `${i.quantity}× ${i.product.name}`).join(", ")}
                      {d.category && ` · ${d.category.name}`}
                    </p>
                    {(d.startsAt || d.endsAt) && (
                      <p className="text-xs text-ink/50">
                        {d.startsAt ? `From ${formatDateTime(d.startsAt)}` : ""} {d.endsAt ? `until ${formatDateTime(d.endsAt)}` : ""}
                      </p>
                    )}
                  </div>
                  <span className="hidden font-extrabold sm:block">{d.type === "BUNDLE" && d.price != null ? formatPKR(d.price) : "Product price"}</span>
                  <span className={`chip ${st.cls}`}>{st.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

type DealForm = {
  type: "BUNDLE" | "BOGO";
  title: string;
  slug: string;
  description: string;
  badge: string;
  price: number | "" | null;
  imageUrl: string | null;
  categoryId: string;
  buyQuantity: number;
  freeQuantity: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  featured: boolean;
  sortOrder: number;
  adminNote: string;
  items: { productId: string; quantity: number }[];
};

const BLANK: DealForm = {
  type: "BUNDLE",
  title: "",
  slug: "",
  description: "",
  badge: "",
  price: "",
  imageUrl: null,
  categoryId: "",
  buyQuantity: 1,
  freeQuantity: 1,
  startsAt: null,
  endsAt: null,
  active: true,
  featured: false,
  sortOrder: 0,
  adminNote: "",
  items: [{ productId: "", quantity: 1 }],
};

export function DealEditor({ id }: { id?: string }) {
  const router = useRouter();
  const isNew = !id;
  const { data: products } = useApi<{ products: { id: string; name: string; price: number | null; options: unknown[] }[] }>("/api/admin/products");
  const { data: cats } = useApi<{ categories: { id: string; name: string }[] }>("/api/admin/categories");
  const { data: existing, error } = useApi<{ deal: DealForm & { id: string } }>(id ? `/api/admin/deals/${id}` : null);
  const [form, setForm] = useState<DealForm | null>(isNew ? BLANK : null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  if (!form && existing) {
    const d = existing.deal;
    setForm({
      ...d,
      description: d.description ?? "",
      badge: d.badge ?? "",
      categoryId: d.categoryId ?? "",
      adminNote: d.adminNote ?? "",
      price: d.price ?? "",
      items: d.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    });
  }
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!form) return <div className="h-96 animate-pulse rounded-3xl bg-white/70" />;

  const set = <K extends keyof DealForm>(k: K, v: DealForm[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const priceOf = (pid: string) => products?.products.find((p) => p.id === pid)?.price ?? null;
  const separate = form.items.reduce<number | null>((s, i) => {
    const p = priceOf(i.productId);
    return s == null || p == null ? null : s + p * i.quantity;
  }, 0);

  async function save() {
    if (!form) return;
    setBusy(true);
    setErrors({});
    setMsg(null);
    try {
      const payload = {
        ...form,
        slug: form.slug || undefined,
        price: form.type === "BUNDLE" && form.price !== "" ? Number(form.price) : null,
        categoryId: form.categoryId || null,
        items: (form.type === "BOGO" ? form.items.slice(0, 1) : form.items).filter((i) => i.productId),
      };
      const res = await api<{ deal: { id: string } }>(isNew ? "/api/admin/deals" : `/api/admin/deals/${id}`, {
        method: isNew ? "POST" : "PATCH",
        json: payload,
      });
      if (isNew) router.replace(`/admin/deals/${res.deal.id}`);
      else setMsg({ tone: "success", text: "Saved. Live on the website now." });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors);
        setMsg({ tone: "error", text: e.message });
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !window.confirm("Delete this deal? Past orders keep their details.")) return;
    await api(`/api/admin/deals/${id}`, { method: "DELETE" });
    router.replace("/admin/deals");
  }

  return (
    <>
      <Link href="/admin/deals" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-ink/60 hover:text-ink">
        <ArrowLeftIcon size={16} /> All deals
      </Link>
      <PageHeader
        title={isNew ? "New deal" : form.title || "Deal"}
        actions={
          <>
            {!isNew && (
              <Button variant="secondary" onClick={remove}>
                <TrashIcon size={16} /> Delete
              </Button>
            )}
            <Button onClick={save} busy={busy}>
              {isNew ? "Create deal" : "Save changes"}
            </Button>
          </>
        }
      />
      {msg && (
        <div className="mb-6">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card title="Deal type">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["BUNDLE", "Bundle / combo", "Fixed price for a set of items (e.g. 3 Shapater Rolls for Rs. 1,400)."],
                  ["BOGO", "Buy One Get One", "Customer pays for the product and gets free extras automatically."],
                ] as const
              ).map(([v, t, d]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set("type", v)}
                  className={`rounded-2xl border p-4 text-left transition ${form.type === v ? "border-brand-red bg-brand-red/5" : "border-black/10 hover:border-black/30"}`}
                >
                  <p className="font-extrabold">{t}</p>
                  <p className="mt-1 text-xs text-ink/60">{d}</p>
                </button>
              ))}
            </div>
          </Card>
          <Card title="Wording">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" error={errors.title} className="sm:col-span-2">
                <input className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field label="Badge / promotional wording" error={errors.badge} hint='e.g. "Squad Deal", "Buy 1 Get 1 Free"'>
                <input className={inputCls} value={form.badge} onChange={(e) => set("badge", e.target.value)} />
              </Field>
              <Field label="URL slug" error={errors.slug} hint="Optional">
                <input className={inputCls} value={form.slug} onChange={(e) => set("slug", e.target.value)} />
              </Field>
              <Field label="Description" error={errors.description} className="sm:col-span-2">
                <textarea className={`${inputCls} min-h-20`} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
            </div>
          </Card>
          <Card title={form.type === "BOGO" ? "Product" : "Products in this deal"}>
            {errors.items && (
              <div className="mb-3">
                <Notice tone="error">{errors.items}</Notice>
              </div>
            )}
            <div className="flex flex-col gap-3">
              {(form.type === "BOGO" ? form.items.slice(0, 1) : form.items).map((it, i) => (
                <div key={i} className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end">
                  <Field label="Product">
                    <select className={inputCls} value={it.productId} onChange={(e) => set("items", form.items.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))}>
                      <option value="">Choose…</option>
                      {products?.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.price != null ? ` (${formatPKR(p.price)})` : ""}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {form.type === "BUNDLE" && (
                    <Field label="Quantity">
                      <input className={inputCls} type="number" min={1} max={20} value={it.quantity} onChange={(e) => set("items", form.items.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))} />
                    </Field>
                  )}
                  {form.type === "BUNDLE" && form.items.length > 1 && (
                    <Button variant="ghost" onClick={() => set("items", form.items.filter((_, j) => j !== i))} aria-label="Remove product">
                      <TrashIcon size={16} />
                    </Button>
                  )}
                </div>
              ))}
              {form.type === "BUNDLE" && (
                <Button variant="secondary" className="w-fit" onClick={() => set("items", [...form.items, { productId: "", quantity: 1 }])}>
                  <PlusIcon size={16} /> Add product
                </Button>
              )}
              {form.type === "BOGO" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Customer buys">
                    <input className={inputCls} type="number" min={1} max={10} value={form.buyQuantity} onChange={(e) => set("buyQuantity", Number(e.target.value))} />
                  </Field>
                  <Field label="Gets free">
                    <input className={inputCls} type="number" min={1} max={10} value={form.freeQuantity} onChange={(e) => set("freeQuantity", Number(e.target.value))} />
                  </Field>
                </div>
              )}
            </div>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card title="Price & schedule">
            <div className="flex flex-col gap-4">
              {form.type === "BUNDLE" ? (
                <Field label="Deal price (PKR)" error={errors.price} hint={separate ? `Bought separately: ${formatPKR(separate)}` : undefined}>
                  <input className={inputCls} type="number" min={0} value={form.price ?? ""} onChange={(e) => set("price", e.target.value === "" ? "" : Number(e.target.value))} />
                </Field>
              ) : (
                <p className="text-sm text-ink/60">The customer pays the product&apos;s current price. Free items are added automatically.</p>
              )}
              <Field label="Starts (optional)" error={errors.startsAt}>
                <input className={inputCls} type="datetime-local" value={toLocalInput(form.startsAt)} onChange={(e) => set("startsAt", fromLocalInput(e.target.value))} />
              </Field>
              <Field label="Ends (optional)" error={errors.endsAt} hint="Times are Pakistan time.">
                <input className={inputCls} type="datetime-local" value={toLocalInput(form.endsAt)} onChange={(e) => set("endsAt", fromLocalInput(e.target.value))} />
              </Field>
              <Toggle checked={form.active} onChange={(v) => set("active", v)} label="Enabled" />
              <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Featured" hint="Shown on the home page." />
              <Field label="Show in menu section">
                <select className={inputCls} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">Deals page only</option>
                  {cats?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Display order">
                <input className={inputCls} type="number" min={0} value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
              </Field>
            </div>
          </Card>
          <Card title="Deal image">
            <MediaUpload kind="image" value={form.imageUrl} onChange={(v) => set("imageUrl", v)} label="Image (optional - uses the product photo if empty)" />
          </Card>
          <Card title="Internal note">
            <textarea className={`${inputCls} min-h-20`} value={form.adminNote} onChange={(e) => set("adminNote", e.target.value)} />
          </Card>
        </div>
      </div>
    </>
  );
}
