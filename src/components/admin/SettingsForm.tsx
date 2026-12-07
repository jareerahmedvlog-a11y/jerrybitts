"use client";

import { useState } from "react";
import { api, ApiError, useApi } from "@/lib/admin-client";
import { useAdmin } from "./AdminShell";
import { Button, Card, Field, inputCls, MediaUpload, Notice, PageHeader, Toggle } from "./ui";

type Settings = {
  siteName: string;
  tagline: string;
  logoUrl: string;
  heroHeading: string;
  heroDescription: string;
  contactPhone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  youtubeUrl: string | null;
  promoBannerActive: boolean;
  promoBannerText: string | null;
  promoBannerLink: string | null;
  mode3dEnabled: boolean;
  modeNormalEnabled: boolean;
  footerText: string | null;
  operatingHours: string | null;
  acceptingOrders: boolean;
  deliveryEnabled: boolean;
  takeawayEnabled: boolean;
  deliveryFee: number;
  freeDeliveryMinimum: number | null;
  minimumOrderAmount: number;
  deliveryNote: string | null;
  orderSoundEnabled: boolean;
  whatsappNotifyEnabled: boolean;
  whatsappNotifyNumber: string | null;
  burgerProductId: string | null;
  rollProductId: string | null;
};

const DEFAULT_LOGO = "/brand/jerry-bites-logo.png";

export function SettingsForm() {
  const { admin } = useAdmin();
  const { data, error } = useApi<{ settings: Settings; whatsappApiConfigured: boolean }>("/api/admin/settings");
  const { data: products } = useApi<{ products: { id: string; name: string; category: { name: string } }[] }>("/api/admin/products");
  const [form, setForm] = useState<Settings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  if (!form && data) setForm(data.settings);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!form || !data) return <div className="h-96 animate-pulse rounded-3xl bg-white/70" />;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const text = (k: keyof Settings) => (form[k] as string | null) ?? "";
  const readOnly = admin.role !== "OWNER";

  async function save() {
    if (!form) return;
    setBusy(true);
    setErrors({});
    setMsg(null);
    try {
      await api("/api/admin/settings", {
        method: "PATCH",
        json: {
          ...form,
          deliveryFee: Number(form.deliveryFee) || 0,
          minimumOrderAmount: Number(form.minimumOrderAmount) || 0,
          freeDeliveryMinimum: form.freeDeliveryMinimum === null || (form.freeDeliveryMinimum as unknown) === "" ? null : Number(form.freeDeliveryMinimum),
        },
      });
      setMsg({ tone: "success", text: "Settings saved. The website uses them right away." });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors);
        setMsg({ tone: "error", text: e.message });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Website settings"
        description="Brand, homepage text, contact details, ordering rules and notifications."
        actions={
          <Button onClick={save} busy={busy} disabled={readOnly}>
            Save settings
          </Button>
        }
      />
      {readOnly && (
        <div className="mb-6">
          <Notice tone="warning">Only the owner account can change settings.</Notice>
        </div>
      )}
      {msg && (
        <div className="mb-6">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Brand & homepage">
          <div className="flex flex-col gap-4">
            <MediaUpload kind="image" value={form.logoUrl} onChange={(v) => set("logoUrl", v ?? DEFAULT_LOGO)} label="Website logo" />
            {form.logoUrl !== DEFAULT_LOGO && (
              <Button variant="ghost" className="w-fit" onClick={() => set("logoUrl", DEFAULT_LOGO)}>
                Restore original Jerry Bites logo
              </Button>
            )}
            <Field label="Website name" error={errors.siteName}>
              <input className={inputCls} value={form.siteName} onChange={(e) => set("siteName", e.target.value)} />
            </Field>
            <Field label="Tagline" error={errors.tagline}>
              <input className={inputCls} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
            </Field>
            <Field label="Hero heading" error={errors.heroHeading}>
              <input className={inputCls} value={form.heroHeading} onChange={(e) => set("heroHeading", e.target.value)} />
            </Field>
            <Field label="Hero description" error={errors.heroDescription}>
              <textarea className={`${inputCls} min-h-20`} value={form.heroDescription} onChange={(e) => set("heroDescription", e.target.value)} />
            </Field>
            <Field label="Footer text" error={errors.footerText}>
              <textarea className={`${inputCls} min-h-16`} value={text("footerText")} onChange={(e) => set("footerText", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Promotional banner">
          <div className="flex flex-col gap-4">
            <Toggle checked={form.promoBannerActive} onChange={(v) => set("promoBannerActive", v)} label="Show banner at the top of the website" />
            <Field label="Banner text" error={errors.promoBannerText}>
              <input className={inputCls} value={text("promoBannerText")} onChange={(e) => set("promoBannerText", e.target.value)} placeholder="e.g. Squad deal: 3 Shapater Rolls for Rs. 1,400" />
            </Field>
            <Field label="Banner link (optional)" error={errors.promoBannerLink} hint="e.g. /deals">
              <input className={inputCls} value={text("promoBannerLink")} onChange={(e) => set("promoBannerLink", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Contact & social">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact phone" error={errors.contactPhone}>
              <input className={inputCls} value={text("contactPhone")} onChange={(e) => set("contactPhone", e.target.value)} />
            </Field>
            <Field label="WhatsApp number" error={errors.whatsappNumber}>
              <input className={inputCls} value={text("whatsappNumber")} onChange={(e) => set("whatsappNumber", e.target.value)} />
            </Field>
            <Field label="E-mail" error={errors.email}>
              <input className={inputCls} value={text("email")} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="Operating hours (general)" error={errors.operatingHours}>
              <input className={inputCls} value={text("operatingHours")} onChange={(e) => set("operatingHours", e.target.value)} />
            </Field>
            {(["instagramUrl", "facebookUrl", "tiktokUrl", "youtubeUrl"] as const).map((k) => (
              <Field key={k} label={k.replace("Url", "").replace(/^./, (c) => c.toUpperCase()) + " link"} error={errors[k]}>
                <input className={inputCls} value={text(k)} onChange={(e) => set(k, e.target.value)} placeholder="https://" />
              </Field>
            ))}
          </div>
        </Card>

        <Card title="3D / Normal experience">
          <div className="flex flex-col gap-3">
            <Toggle checked={form.mode3dEnabled} onChange={(v) => set("mode3dEnabled", v)} label="3D experience available" />
            <Toggle
              checked={form.modeNormalEnabled}
              onChange={(v) => set("modeNormalEnabled", v)}
              label="Normal experience available"
              hint="Devices without 3D support always get Normal mode so they can still order."
            />
            <Field label="Product sold in the 3D burger scene">
              <select className={inputCls} value={form.burgerProductId ?? ""} onChange={(e) => set("burgerProductId", e.target.value || null)}>
                <option value="">None</option>
                {products?.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.category.name})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Product sold in the 3D roll scene" hint="Its ingredients choose the 3D fillings; its deals appear as options.">
              <select className={inputCls} value={form.rollProductId ?? ""} onChange={(e) => set("rollProductId", e.target.value || null)}>
                <option value="">None</option>
                {products?.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.category.name})
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card title="Ordering & delivery">
          <div className="flex flex-col gap-3">
            <Toggle checked={form.acceptingOrders} onChange={(v) => set("acceptingOrders", v)} label="Accepting online orders" hint="Turn off to pause ordering on the whole website." />
            <Toggle checked={form.deliveryEnabled} onChange={(v) => set("deliveryEnabled", v)} label="Delivery enabled" />
            <Toggle checked={form.takeawayEnabled} onChange={(v) => set("takeawayEnabled", v)} label="Takeaway enabled" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Delivery fee (PKR)" error={errors.deliveryFee}>
                <input className={inputCls} type="number" min={0} value={form.deliveryFee} onChange={(e) => set("deliveryFee", Number(e.target.value))} />
              </Field>
              <Field label="Free delivery from (PKR)" error={errors.freeDeliveryMinimum} hint="Optional">
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={form.freeDeliveryMinimum ?? ""}
                  onChange={(e) => set("freeDeliveryMinimum", e.target.value === "" ? null : Number(e.target.value))}
                />
              </Field>
              <Field label="Minimum order (PKR)" error={errors.minimumOrderAmount}>
                <input className={inputCls} type="number" min={0} value={form.minimumOrderAmount} onChange={(e) => set("minimumOrderAmount", Number(e.target.value))} />
              </Field>
            </div>
            <Field label="Delivery note shown at checkout" error={errors.deliveryNote}>
              <input className={inputCls} value={text("deliveryNote")} onChange={(e) => set("deliveryNote", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Order notifications">
          <div className="flex flex-col gap-3">
            <Toggle checked={form.orderSoundEnabled} onChange={(v) => set("orderSoundEnabled", v)} label="Play a sound in the admin panel for new orders" />
            <Toggle
              checked={form.whatsappNotifyEnabled}
              onChange={(v) => set("whatsappNotifyEnabled", v)}
              label="Also send new orders to WhatsApp"
              hint={data.whatsappApiConfigured ? "WhatsApp Cloud API is configured on the server." : "Requires WhatsApp Cloud API keys on the server (see README). Until then nothing is sent."}
            />
            <Field label="WhatsApp number to notify" error={errors.whatsappNotifyNumber} hint="International format, e.g. +92 3XX XXXXXXX">
              <input className={inputCls} value={text("whatsappNotifyNumber")} onChange={(e) => set("whatsappNotifyNumber", e.target.value)} />
            </Field>
            <p className="text-xs text-ink/50">The admin panel and database remain the official order record either way.</p>
          </div>
        </Card>
      </div>
      <div className="mt-8 flex justify-end">
        <Button onClick={save} busy={busy} disabled={readOnly}>
          Save settings
        </Button>
      </div>
    </>
  );
}
