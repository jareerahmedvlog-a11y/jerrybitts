"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { api, ApiError, fromLocalInput, toLocalInput, useApi } from "@/lib/admin-client";
import type { AdminProduct } from "./ProductsList";
import { Button, Card, Field, inputCls, MediaUpload, Notice, PageHeader, Toggle } from "./ui";

const ModelPreview = dynamic(() => import("./ModelPreview"), { ssr: false });

type Option = { id?: string; name: string; description: string | null; price: number | string; active: boolean; sortOrder: number };

const EMPTY: Omit<AdminProduct, "id" | "category" | "options"> & { options: Option[] } = {
  name: "",
  slug: "",
  description: "",
  categoryId: "",
  price: null,
  promoPrice: null,
  promoActive: false,
  promoLabel: "",
  promoStartsAt: null,
  promoEndsAt: null,
  badge: "",
  dealNote: "",
  ingredients: [],
  imageUrl: null,
  modelUrl: null,
  model3dEnabled: true,
  animationEnabled: true,
  builtinModel: "NONE",
  available: true,
  active: true,
  featured: false,
  sortOrder: 0,
  adminNote: "",
  options: [],
};

const BUILTINS = [
  ["NONE", "None - photo only (unless a model is uploaded)"],
  ["BURGER", "Burger"],
  ["ROLL", "Giant roll"],
  ["PIZZA", "Pizza (size from product name)"],
  ["TIKKA", "Tikka plate with chapati"],
] as const;

export function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const isNew = !id;
  const { data: catData } = useApi<{ categories: { id: string; name: string }[] }>("/api/admin/categories");
  const { data: existing, error: loadError } = useApi<{ product: AdminProduct & { dealItems: { deal: { id: string; title: string } }[] } }>(
    id ? `/api/admin/products/${id}` : null,
  );
  const [form, setForm] = useState<typeof EMPTY | null>(isNew ? EMPTY : null);
  const [ingredientText, setIngredientText] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  if (!form && existing) {
    const p = existing.product;
    setForm({
      ...p,
      description: p.description ?? "",
      promoLabel: p.promoLabel ?? "",
      badge: p.badge ?? "",
      dealNote: p.dealNote ?? "",
      adminNote: p.adminNote ?? "",
      options: p.options,
    });
  }

  if (loadError) return <Notice tone="error">{loadError}</Notice>;
  if (!form) return <div className="h-96 animate-pulse rounded-3xl bg-white/70" />;

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const err = (k: string) => errors[k];

  async function save() {
    if (!form) return;
    setBusy(true);
    setErrors({});
    setMsg(null);
    const payload = {
      ...form,
      price: form.price === null || (form.price as unknown) === "" ? null : Number(form.price),
      promoPrice: form.promoPrice === null || (form.promoPrice as unknown) === "" ? null : Number(form.promoPrice),
      slug: form.slug || undefined,
      options: form.options.map((o, i) => ({ ...o, price: Number(o.price), sortOrder: i })),
    };
    try {
      const res = await api<{ product: { id: string } }>(isNew ? "/api/admin/products" : `/api/admin/products/${id}`, {
        method: isNew ? "POST" : "PATCH",
        json: payload,
      });
      if (isNew) {
        router.replace(`/admin/products/${res.product.id}`);
      } else {
        setMsg({ tone: "success", text: "Saved. The website now shows these changes." });
      }
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors);
        setMsg({ tone: "error", text: e.message });
      } else setMsg({ tone: "error", text: "Save failed" });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !window.confirm("Delete this product permanently? Past orders keep their details.")) return;
    setBusy(true);
    try {
      await api(`/api/admin/products/${id}`, { method: "DELETE" });
      router.replace("/admin/products");
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Delete failed" });
      setBusy(false);
    }
  }

  function addIngredient() {
    const parts = ingredientText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length && form) set("ingredients", [...form.ingredients, ...parts.filter((p) => !form.ingredients.includes(p))]);
    setIngredientText("");
  }

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-ink/60 hover:text-ink">
        <ArrowLeftIcon size={16} /> All products
      </Link>
      <PageHeader
        title={isNew ? "New product" : form.name || "Product"}
        actions={
          <>
            {!isNew && (
              <Button variant="secondary" onClick={remove} disabled={busy}>
                <TrashIcon size={16} /> Delete
              </Button>
            )}
            <Button onClick={save} busy={busy}>
              {isNew ? "Create product" : "Save changes"}
            </Button>
          </>
        }
      />
      {msg && (
        <div className="mb-6">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
      {form.adminNote && (
        <div className="mb-6">
          <Notice tone="warning">Internal note: {form.adminNote}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name" error={err("name")} className="sm:col-span-2">
                <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label="Category" error={err("categoryId")}>
                <select className={inputCls} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">Choose…</option>
                  {catData?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="URL slug" error={err("slug")} hint="Leave empty to create from the name.">
                <input className={inputCls} value={form.slug} onChange={(e) => set("slug", e.target.value)} />
              </Field>
              <Field label="Description" error={err("description")} className="sm:col-span-2">
                <textarea className={`${inputCls} min-h-24`} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <Field label="Badge" error={err("badge")} hint='Short tag on the card, e.g. "Promotional Offer".'>
                <input className={inputCls} value={form.badge ?? ""} onChange={(e) => set("badge", e.target.value)} />
              </Field>
              <Field label="Deal description" error={err("dealNote")} hint="Optional line highlighting an offer.">
                <input className={inputCls} value={form.dealNote ?? ""} onChange={(e) => set("dealNote", e.target.value)} />
              </Field>
              <Field label="Display order" error={err("sortOrder")} hint="Lower numbers show first.">
                <input className={inputCls} type="number" min={0} value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
              </Field>
            </div>
          </Card>

          <Card title="Price">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Regular price (PKR)"
                error={err("price")}
                hint={form.options.length > 0 ? "Ignored while price options exist." : "Leave empty if this item is only sold inside deals."}
              >
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={form.price ?? ""}
                  onChange={(e) => set("price", e.target.value === "" ? null : Number(e.target.value))}
                />
              </Field>
              <div />
              <div className="sm:col-span-2">
                <Toggle checked={form.promoActive} onChange={(v) => set("promoActive", v)} label="Promotion active" hint="Shows the promotional price instead of the regular price." />
              </div>
              <Field label="Promotional price (PKR)" error={err("promoPrice")}>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={form.promoPrice ?? ""}
                  onChange={(e) => set("promoPrice", e.target.value === "" ? null : Number(e.target.value))}
                />
              </Field>
              <Field label="Promotion label" error={err("promoLabel")}>
                <input className={inputCls} value={form.promoLabel ?? ""} onChange={(e) => set("promoLabel", e.target.value)} placeholder="e.g. Special Promo" />
              </Field>
              <Field label="Promotion starts (optional)" error={err("promoStartsAt")}>
                <input className={inputCls} type="datetime-local" value={toLocalInput(form.promoStartsAt)} onChange={(e) => set("promoStartsAt", fromLocalInput(e.target.value))} />
              </Field>
              <Field label="Promotion ends (optional)" error={err("promoEndsAt")} hint="After this time the regular price applies automatically.">
                <input className={inputCls} type="datetime-local" value={toLocalInput(form.promoEndsAt)} onChange={(e) => set("promoEndsAt", fromLocalInput(e.target.value))} />
              </Field>
            </div>
          </Card>

          <Card
            title="Price options"
            actions={
              <Button
                variant="secondary"
                type="button"
                onClick={() => set("options", [...form.options, { name: "", description: "", price: "", active: true, sortOrder: form.options.length }])}
              >
                <PlusIcon size={16} /> Add option
              </Button>
            }
          >
            <p className="mb-4 text-sm text-ink/60">
              Use options when one item has separately priced choices (e.g. Small Pizza: single promo price, or Buy One Get One). Customers pick one.
            </p>
            {form.options.length === 0 && <p className="text-sm text-ink/40">No options - the regular price is used.</p>}
            <div className="flex flex-col gap-3">
              {form.options.map((o, i) => (
                <div key={o.id ?? `new-${i}`} className="grid gap-3 rounded-2xl bg-ink/[0.03] p-3 sm:grid-cols-[1.4fr_1.6fr_0.8fr_auto_auto] sm:items-end">
                  <Field label="Option name" error={err(`options.${i}.name`)}>
                    <input className={inputCls} value={o.name} onChange={(e) => set("options", form.options.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  </Field>
                  <Field label="Description">
                    <input className={inputCls} value={o.description ?? ""} onChange={(e) => set("options", form.options.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                  </Field>
                  <Field label="Price" error={err(`options.${i}.price`)}>
                    <input className={inputCls} type="number" min={0} value={o.price} onChange={(e) => set("options", form.options.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                  </Field>
                  <label className="flex items-center gap-2 pb-3 text-sm font-bold">
                    <input type="checkbox" checked={o.active} onChange={(e) => set("options", form.options.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} />
                    On
                  </label>
                  <Button variant="ghost" type="button" onClick={() => set("options", form.options.filter((_, j) => j !== i))} aria-label="Remove option">
                    <TrashIcon size={16} />
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Ingredients">
            <p className="mb-3 text-sm text-ink/60">Shown on the menu. For rolls, these also choose the fillings shown in the 3D cooking scene.</p>
            <div className="flex flex-wrap gap-2">
              {form.ingredients.map((ing) => (
                <span key={ing} className="chip bg-cream text-ink">
                  {ing}
                  <button type="button" onClick={() => set("ingredients", form.ingredients.filter((x) => x !== ing))} aria-label={`Remove ${ing}`} className="ml-1 opacity-60 hover:opacity-100">
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                className={inputCls}
                placeholder="Add ingredients, separated by commas"
                value={ingredientText}
                onChange={(e) => setIngredientText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addIngredient();
                  }
                }}
              />
              <Button variant="secondary" type="button" onClick={addIngredient}>
                Add
              </Button>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Visibility">
            <div className="flex flex-col gap-2">
              <Toggle checked={form.active} onChange={(v) => set("active", v)} label="Show on website" hint="Turn off to hide without deleting." />
              <Toggle checked={form.available} onChange={(v) => set("available", v)} label="Available to order" hint='Off shows "Sold out today".' />
              <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Featured" />
            </div>
          </Card>
          <Card title="Photo">
            <MediaUpload kind="image" value={form.imageUrl} onChange={(v) => set("imageUrl", v)} label="Normal product photo" />
          </Card>
          <Card title="3D">
            <div className="flex flex-col gap-4">
              <Toggle checked={form.model3dEnabled} onChange={(v) => set("model3dEnabled", v)} label="3D enabled" hint="When off, 3D mode shows the photo instead." />
              <Toggle checked={form.animationEnabled} onChange={(v) => set("animationEnabled", v)} label="3D animation enabled" hint="Turntable spin and any animation inside the model." />
              <MediaUpload kind="model" value={form.modelUrl} onChange={(v) => set("modelUrl", v)} label="3D model file (.glb / .gltf)" />
              {form.modelUrl && <ModelPreview url={form.modelUrl} />}
              <Field label="Built-in 3D model" hint="Used when no file is uploaded. With neither, customers see the photo.">
                <select className={inputCls} value={form.builtinModel} onChange={(e) => set("builtinModel", e.target.value as typeof form.builtinModel)}>
                  {BUILTINS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>
          <Card title="Internal note">
            <textarea
              className={`${inputCls} min-h-24`}
              value={form.adminNote ?? ""}
              onChange={(e) => set("adminNote", e.target.value)}
              placeholder="Only visible to admins."
            />
          </Card>
          {!isNew && existing && existing.product.dealItems.length > 0 && (
            <Card title="Used in deals">
              <ul className="flex flex-col gap-1 text-sm">
                {existing.product.dealItems.map((d) => (
                  <li key={d.deal.id}>
                    <Link className="font-bold text-brand-red" href={`/admin/deals/${d.deal.id}`}>
                      {d.deal.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      <div className="mt-8 flex justify-end">
        <Button onClick={save} busy={busy}>
          {isNew ? "Create product" : "Save changes"}
        </Button>
      </div>
    </>
  );
}
