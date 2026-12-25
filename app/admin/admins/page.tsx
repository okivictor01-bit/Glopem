"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AdminGuard from "@/components/AdminGuard";

interface AdminRow {
  user_id: string;
  full_name: string | null;
  email: string | null;
  is_me: boolean;
}

async function api(method: string, body?: object) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token ?? "";
  const res = await fetch("/api/admin/admins", {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
  return json;
}

export default function ManageAdminsPage() {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [pwMessage, setPwMessage] = useState("");

  async function load() {
    try {
      const json = await api("GET");
      setAdmins(json.admins ?? []);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api("POST", { full_name: fullName, email, password });
      setMessage(`${email} is now an admin.`);
      setFullName("");
      setEmail("");
      setPassword("");
      load();
    } catch (err: any) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function removeAdmin(row: AdminRow) {
    const who = row.full_name ?? row.email ?? "this user";
    if (!window.confirm(`Remove admin access for ${who}?`)) return;
    setError("");
    setMessage("");
    try {
      await api("DELETE", { user_id: row.user_id });
      setMessage("Admin removed.");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMessage("");
    if (newPassword.length < 8) {
      setPwMessage("Password must be at least 8 characters.");
      return;
    }
    const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
    setPwMessage(pwError ? pwError.message : "Password changed.");
    if (!pwError) setNewPassword("");
  }

  return (
    <AdminGuard>
      <div className="grid gap-8">
        <h1 className="text-2xl font-bold">Manage Admins</h1>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}

        <div className="grid gap-2">
          {admins.map((a) => (
            <div
              key={a.user_id}
              className="border rounded p-3 text-sm flex justify-between items-center gap-3"
            >
              <span className="break-all">
                <span className="font-medium">{a.full_name ?? "Admin"}</span>
                {a.is_me && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                <br />
                <span className="text-gray-500">{a.email ?? a.user_id}</span>
              </span>
              {!a.is_me && (
                <button
                  onClick={() => removeAdmin(a)}
                  className="text-red-600 text-xs underline shrink-0"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={addAdmin} className="grid gap-3 max-w-md border rounded p-4">
          <h2 className="font-semibold">Add an admin</h2>
          <input
            className="border rounded px-3 py-2"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <input
            className="border rounded px-3 py-2"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="border rounded px-3 py-2"
            type="text"
            placeholder="Temporary password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="text-xs text-gray-500">
            New person: enter a temporary password and share it with them. If they
            already have an account, leave the password blank.
          </p>
          <button
            disabled={busy}
            className="bg-black text-white rounded px-4 py-2 font-medium disabled:opacity-50"
          >
            {busy ? "Adding…" : "Add admin"}
          </button>
        </form>

        <form onSubmit={changePassword} className="grid gap-3 max-w-md border rounded p-4">
          <h2 className="font-semibold">Change my password</h2>
          <input
            className="border rounded px-3 py-2"
            type="password"
            placeholder="New password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          {pwMessage && <p className="text-sm text-gray-700">{pwMessage}</p>}
          <button className="bg-black text-white rounded px-4 py-2 font-medium">
            Change password
          </button>
        </form>
      </div>
    </AdminGuard>
  );
}
