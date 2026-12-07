"use client";

import { useState } from "react";
import { api, ApiError, useApi } from "@/lib/admin-client";
import { formatDateTime } from "@/lib/format";
import { useAdmin } from "./AdminShell";
import { Button, Card, Field, inputCls, Notice, PageHeader } from "./ui";

type AdminRow = { id: string; name: string; email: string; role: "OWNER" | "STAFF"; active: boolean; lastLoginAt: string | null };

function AdminUsers() {
  const { admin } = useAdmin();
  const { data, reload } = useApi<{ admins: AdminRow[] }>("/api/admin/admins");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "STAFF" as "OWNER" | "STAFF" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    setErrors({});
    try {
      await api("/api/admin/admins", { method: "POST", json: form });
      setForm({ name: "", email: "", password: "", role: "STAFF" });
      reload(true);
    } catch (e) {
      if (e instanceof ApiError) setErrors({ ...e.fieldErrors, _: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggle(a: AdminRow) {
    await api(`/api/admin/admins/${a.id}`, { method: "PATCH", json: { active: !a.active } });
    reload(true);
  }

  return (
    <Card title="Admin accounts">
      <ul className="mb-6 divide-y divide-black/5">
        {data?.admins.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-bold">
                {a.name} <span className="chip ml-1 bg-ink/5">{a.role === "OWNER" ? "Owner" : "Staff"}</span>
                {!a.active && <span className="chip ml-1 bg-brand-red/10 text-brand-red">Disabled</span>}
              </p>
              <p className="truncate text-xs text-ink/50">
                {a.email} · {a.lastLoginAt ? `last sign-in ${formatDateTime(a.lastLoginAt)}` : "never signed in"}
              </p>
            </div>
            {a.id !== admin.id && (
              <Button variant="secondary" onClick={() => toggle(a)}>
                {a.active ? "Disable" : "Enable"}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="mb-3 text-sm font-extrabold">Add an account</p>
      {errors._ && (
        <div className="mb-3">
          <Notice tone="error">{errors._}</Notice>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="E-mail" error={errors.email}>
          <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Temporary password" error={errors.password} hint="At least 10 characters. Ask them to change it.">
          <input className={inputCls} type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Role" hint="Staff can manage orders and the menu, but not website settings or accounts.">
          <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "OWNER" | "STAFF" })}>
            <option value="STAFF">Staff</option>
            <option value="OWNER">Owner</option>
          </select>
        </Field>
      </div>
      <Button className="mt-4" onClick={add} busy={busy}>
        Add account
      </Button>
    </Card>
  );
}

export function AccountPage() {
  const { admin } = useAdmin();
  const [form, setForm] = useState({ name: admin.name, email: admin.email, currentPassword: "", newPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setErrors({});
    setMsg(null);
    try {
      await api("/api/admin/account", { method: "PATCH", json: form });
      setForm((f) => ({ ...f, currentPassword: "", newPassword: "" }));
      setMsg({ tone: "success", text: form.newPassword ? "Saved. Your password was changed and other devices were signed out." : "Saved." });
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
      <PageHeader title="Account" description="Your sign-in details." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your profile">
          {msg && (
            <div className="mb-4">
              <Notice tone={msg.tone}>{msg.text}</Notice>
            </div>
          )}
          <div className="flex flex-col gap-4">
            <Field label="Name" error={errors.name}>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="E-mail (used to sign in)" error={errors.email}>
              <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="New password" error={errors.newPassword} hint="Leave empty to keep your current password.">
              <input className={inputCls} type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
            </Field>
            <Field label="Current password (required to save)" error={errors.currentPassword}>
              <input className={inputCls} type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
            </Field>
            <Button onClick={save} busy={busy} className="w-fit">
              Save
            </Button>
          </div>
        </Card>
        {admin.role === "OWNER" && <AdminUsers />}
      </div>
    </>
  );
}
