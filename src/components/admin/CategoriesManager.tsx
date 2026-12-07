"use client";

import { useState } from "react";
import { EditIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { api, ApiError, useApi } from "@/lib/admin-client";
import { Button, Card, EmptyState, Field, inputCls, Modal, Notice, PageHeader, Toggle } from "./ui";

type Category = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  builtinModel: "NONE" | "BURGER" | "ROLL" | "PIZZA" | "TIKKA";
  sortOrder: number;
  active: boolean;
  _count: { products: number; deals: number };
};

const blank = { name: "", slug: "", tagline: "", description: "", builtinModel: "NONE" as Category["builtinModel"], sortOrder: 0, active: true };

export function CategoriesManager() {
  const { data, reload } = useApi<{ categories: Category[] }>("/api/admin/categories");
  const [editing, setEditing] = useState<(typeof blank & { id?: string }) | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    if (!editing) return;
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = editing;
      await api(id ? `/api/admin/categories/${id}` : "/api/admin/categories", {
        method: id ? "PATCH" : "POST",
        json: { ...body, slug: body.slug || undefined, sortOrder: Number(body.sortOrder) },
      });
      setEditing(null);
      reload(true);
    } catch (e) {
      if (e instanceof ApiError) setErrors({ ...e.fieldErrors, _: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: Category) {
    if (!window.confirm(`Delete the "${c.name}" category?`)) return;
    try {
      await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      reload(true);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Menu sections on the website. New categories appear automatically once they have products or deals."
        actions={
          <Button onClick={() => setEditing({ ...blank })}>
            <PlusIcon size={16} /> Add category
          </Button>
        }
      />
      {msg && (
        <div className="mb-4">
          <Notice tone="error">{msg}</Notice>
        </div>
      )}
      {!data ? (
        <div className="h-40 animate-pulse rounded-3xl bg-white/70" />
      ) : data.categories.length === 0 ? (
        <EmptyState title="No categories yet" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.categories.map((c) => (
            <Card key={c.id} className={c.active ? "" : "opacity-60"}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="display text-3xl">{c.name}</p>
                  {c.tagline && <p className="text-sm font-semibold text-brand-red">{c.tagline}</p>}
                  <p className="mt-2 text-xs text-ink/50">
                    {c._count.products} product{c._count.products === 1 ? "" : "s"} · {c._count.deals} deal{c._count.deals === 1 ? "" : "s"} · order {c.sortOrder}
                    {!c.active && " · hidden"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setEditing({
                        id: c.id,
                        name: c.name,
                        slug: c.slug,
                        tagline: c.tagline ?? "",
                        description: c.description ?? "",
                        builtinModel: c.builtinModel,
                        sortOrder: c.sortOrder,
                        active: c.active,
                      })
                    }
                    aria-label={`Edit ${c.name}`}
                  >
                    <EditIcon size={16} />
                  </Button>
                  <Button variant="ghost" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}>
                    <TrashIcon size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit category" : "New category"}>
        {editing && (
          <div className="flex flex-col gap-4">
            {errors._ && <Notice tone="error">{errors._}</Notice>}
            <Field label="Name" error={errors.name}>
              <input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </Field>
            <Field label="Tagline" error={errors.tagline} hint='Short line above the name, e.g. "Giant. Golden. Loaded."'>
              <input className={inputCls} value={editing.tagline} onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} />
            </Field>
            <Field label="Description" error={errors.description}>
              <textarea className={`${inputCls} min-h-20`} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="URL slug" error={errors.slug} hint="Optional">
                <input className={inputCls} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
              </Field>
              <Field label="Display order" error={errors.sortOrder}>
                <input className={inputCls} type="number" min={0} value={editing.sortOrder} onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })} />
              </Field>
            </div>
            <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Show on website" />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={save} busy={busy}>
                Save
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
