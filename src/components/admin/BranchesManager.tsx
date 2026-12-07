"use client";

import { useState } from "react";
import { EditIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { api, ApiError, useApi } from "@/lib/admin-client";
import { Button, Card, EmptyState, Field, inputCls, Modal, Notice, PageHeader, Toggle } from "./ui";

type Branch = {
  id: string;
  name: string;
  slug: string;
  address: string;
  area: string | null;
  city: string;
  phone: string | null;
  whatsapp: string | null;
  hours: string | null;
  hoursVerified: boolean;
  mapUrl: string | null;
  active: boolean;
  acceptingOrders: boolean;
  deliveryAvailable: boolean;
  takeawayAvailable: boolean;
  sortOrder: number;
  adminNote: string | null;
  _count: { orders: number };
};

type BranchForm = Omit<Branch, "id" | "_count"> & { id?: string };

const blank: BranchForm = {
  name: "",
  slug: "",
  address: "",
  area: "",
  city: "Karachi",
  phone: "",
  whatsapp: "",
  hours: "",
  hoursVerified: false,
  mapUrl: "",
  active: true,
  acceptingOrders: true,
  deliveryAvailable: true,
  takeawayAvailable: true,
  sortOrder: 0,
  adminNote: "",
};

export function BranchesManager() {
  const { data, reload } = useApi<{ branches: Branch[] }>("/api/admin/branches");
  const [editing, setEditing] = useState<BranchForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!editing) return;
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = editing;
      await api(id ? `/api/admin/branches/${id}` : "/api/admin/branches", {
        method: id ? "PATCH" : "POST",
        json: { ...body, slug: body.slug || undefined, mapUrl: body.mapUrl || null, sortOrder: Number(body.sortOrder) },
      });
      setEditing(null);
      reload(true);
    } catch (e) {
      if (e instanceof ApiError) setErrors({ ...e.fieldErrors, _: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: Branch) {
    if (!window.confirm(`Delete ${b.name}? Its past orders stay in the records. Consider disabling it instead.`)) return;
    await api(`/api/admin/branches/${b.id}`, { method: "DELETE" });
    reload(true);
  }

  const e = editing;
  const upd = (patch: Partial<BranchForm>) => setEditing((x) => (x ? { ...x, ...patch } : x));

  return (
    <>
      <PageHeader
        title="Branches"
        description="Customers choose a branch when ordering. Only enabled branches that accept orders can be selected."
        actions={
          <Button onClick={() => setEditing({ ...blank })}>
            <PlusIcon size={16} /> Add branch
          </Button>
        }
      />
      {!data ? (
        <div className="h-48 animate-pulse rounded-3xl bg-white/70" />
      ) : data.branches.length === 0 ? (
        <EmptyState title="No branches yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.branches.map((b) => (
            <Card key={b.id} className={b.active ? "" : "opacity-60"}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="display text-3xl">{b.name}</p>
                  <p className="mt-1 text-sm text-ink/70">{b.address}</p>
                  <p className="mt-2 text-sm">
                    <strong>Phone:</strong> {b.phone ?? <span className="text-ink/40">not set</span>}
                  </p>
                  <p className="text-sm">
                    <strong>Hours:</strong> {b.hours ?? <span className="text-ink/40">not set</span>}{" "}
                    {b.hours && !b.hoursVerified && <span className="chip bg-amber-500/15 text-amber-800">Unverified</span>}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className={`chip ${b.active ? "bg-emerald-500/15 text-emerald-700" : "bg-ink/10"}`}>{b.active ? "Enabled" : "Disabled"}</span>
                    <span className={`chip ${b.acceptingOrders ? "bg-emerald-500/15 text-emerald-700" : "bg-brand-red/10 text-brand-red"}`}>
                      {b.acceptingOrders ? "Taking orders" : "Orders paused"}
                    </span>
                    {b.deliveryAvailable && <span className="chip bg-ink/5">Delivery</span>}
                    {b.takeawayAvailable && <span className="chip bg-ink/5">Takeaway</span>}
                    <span className="chip bg-ink/5">{b._count.orders} orders</span>
                  </div>
                  {b.adminNote && <p className="mt-3 text-xs font-semibold text-amber-700">Note: {b.adminNote}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    aria-label={`Edit ${b.name}`}
                    onClick={() =>
                      setEditing({
                        ...b,
                        area: b.area ?? "",
                        phone: b.phone ?? "",
                        whatsapp: b.whatsapp ?? "",
                        hours: b.hours ?? "",
                        mapUrl: b.mapUrl ?? "",
                        adminNote: b.adminNote ?? "",
                      })
                    }
                  >
                    <EditIcon size={16} />
                  </Button>
                  <Button variant="ghost" aria-label={`Delete ${b.name}`} onClick={() => remove(b)}>
                    <TrashIcon size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!e} onClose={() => setEditing(null)} title={e?.id ? "Edit branch" : "New branch"} wide>
        {e && (
          <div className="flex flex-col gap-4">
            {errors._ && <Notice tone="error">{errors._}</Notice>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Branch name" error={errors.name}>
                <input className={inputCls} value={e.name} onChange={(x) => upd({ name: x.target.value })} />
              </Field>
              <Field label="Area" error={errors.area}>
                <input className={inputCls} value={e.area ?? ""} onChange={(x) => upd({ area: x.target.value })} />
              </Field>
              <Field label="Full address" error={errors.address} className="sm:col-span-2">
                <textarea className={`${inputCls} min-h-20`} value={e.address} onChange={(x) => upd({ address: x.target.value })} />
              </Field>
              <Field label="City" error={errors.city}>
                <input className={inputCls} value={e.city} onChange={(x) => upd({ city: x.target.value })} />
              </Field>
              <Field label="Google Maps link (optional)" error={errors.mapUrl} hint="Without one, directions search the address.">
                <input className={inputCls} value={e.mapUrl ?? ""} onChange={(x) => upd({ mapUrl: x.target.value })} />
              </Field>
              <Field label="Phone" error={errors.phone}>
                <input className={inputCls} value={e.phone ?? ""} onChange={(x) => upd({ phone: x.target.value })} />
              </Field>
              <Field label="WhatsApp" error={errors.whatsapp}>
                <input className={inputCls} value={e.whatsapp ?? ""} onChange={(x) => upd({ whatsapp: x.target.value })} />
              </Field>
              <Field label="Operating hours" error={errors.hours} className="sm:col-span-2" hint='e.g. "Daily 12 pm - 3 am"'>
                <input className={inputCls} value={e.hours ?? ""} onChange={(x) => upd({ hours: x.target.value })} />
              </Field>
              <Field label="Display order">
                <input className={inputCls} type="number" min={0} value={e.sortOrder} onChange={(x) => upd({ sortOrder: Number(x.target.value) })} />
              </Field>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Toggle checked={e.hoursVerified} onChange={(v) => upd({ hoursVerified: v })} label="Hours verified" />
              <Toggle checked={e.active} onChange={(v) => upd({ active: v })} label="Show on website" />
              <Toggle checked={e.acceptingOrders} onChange={(v) => upd({ acceptingOrders: v })} label="Accepting online orders" />
              <Toggle checked={e.deliveryAvailable} onChange={(v) => upd({ deliveryAvailable: v })} label="Delivery available" />
              <Toggle checked={e.takeawayAvailable} onChange={(v) => upd({ takeawayAvailable: v })} label="Takeaway available" />
            </div>
            <Field label="Internal note">
              <textarea className={`${inputCls} min-h-16`} value={e.adminNote ?? ""} onChange={(x) => upd({ adminNote: x.target.value })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={save} busy={busy}>
                Save branch
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
