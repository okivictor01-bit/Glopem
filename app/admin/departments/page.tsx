"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AdminGuard from "@/components/AdminGuard";

const COMMON_POSITIONS = [
  "Leader",
  "Assistant Leader",
  "Secretary",
  "Assistant Secretary",
  "Financial Secretary",
  "Treasurer",
  "PRO",
  "Welfare Officer",
  "Member",
];

interface Member {
  id: string;
  department_id: string;
  full_name: string;
  position: string;
  phone: string | null;
  sort_order: number;
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function AdminDepartmentsPage() {
  // add-department form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const [departments, setDepartments] = useState<any[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // team (leader + exco) for the department that is currently open
  const [openId, setOpenId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberName, setMemberName] = useState("");
  const [memberPosition, setMemberPosition] = useState("");
  const [memberPhone, setMemberPhone] = useState("");
  const [memberError, setMemberError] = useState("");
  const [savingMember, setSavingMember] = useState(false);

  async function loadDepartments() {
    const { data } = await supabase
      .from("departments")
      .select("*")
      .order("name", { ascending: true });
    setDepartments(data ?? []);
  }

  async function loadMembers(departmentId: string) {
    const { data } = await supabase
      .from("department_members")
      .select("*")
      .eq("department_id", departmentId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setMembers((data as Member[]) ?? []);
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  function toggleDepartment(id: string) {
    setMemberError("");
    setMemberName("");
    setMemberPosition("");
    setMemberPhone("");
    if (openId === id) {
      setOpenId(null);
      setMembers([]);
      return;
    }
    setOpenId(id);
    setMembers([]);
    loadMembers(id);
  }

  async function handleAddDepartment(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const { error } = await supabase.from("departments").insert({
      name,
      slug: slugify(name),
      description: description || null,
    });

    if (error) {
      setError(
        error.message.includes("duplicate")
          ? "A department with a similar name already exists."
          : "Something went wrong. Please try again."
      );
      return;
    }

    setName("");
    setDescription("");
    loadDepartments();
  }

  async function handleDeleteDepartment(id: string, deptName: string) {
    const confirmed = window.confirm(
      `Delete "${deptName}" and everyone listed in its team? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(id);
    await supabase.from("departments").delete().eq("id", id);
    setDeletingId(null);
    if (openId === id) {
      setOpenId(null);
      setMembers([]);
    }
    loadDepartments();
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!openId) return;
    setMemberError("");
    setSavingMember(true);

    // The leader always lists first; everyone else goes to the end, in the order added.
    const isLeader = memberPosition.trim().toLowerCase() === "leader";
    const nextOrder = Math.max(0, ...members.map((m) => m.sort_order)) + 1;

    const { error } = await supabase.from("department_members").insert({
      department_id: openId,
      full_name: memberName.trim(),
      position: memberPosition.trim(),
      phone: memberPhone.trim() || null,
      sort_order: isLeader ? 0 : nextOrder,
    });

    setSavingMember(false);

    if (error) {
      setMemberError("Could not save. Make sure you are logged in and try again.");
      return;
    }

    setMemberName("");
    setMemberPosition("");
    setMemberPhone("");
    loadMembers(openId);
  }

  async function handleDeleteMember(id: string, fullName: string) {
    const confirmed = window.confirm(`Remove ${fullName} from this team?`);
    if (!confirmed) return;

    await supabase.from("department_members").delete().eq("id", id);
    if (openId) loadMembers(openId);
  }

  return (
    <AdminGuard>
      <div className="grid gap-8">
        <h1 className="text-2xl font-bold">Manage Departments</h1>

        <form
          onSubmit={handleAddDepartment}
          className="grid gap-3 max-w-md border rounded p-4"
        >
          <input
            className="border rounded px-3 py-2"
            placeholder="Department name (e.g. Youth, Choir, Ushering)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <textarea
            className="border rounded px-3 py-2"
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button className="bg-black text-white rounded px-4 py-2 font-medium">
            Add Department
          </button>
          {error && <p className="text-red-600 text-sm">{error}</p>}
        </form>

        <div className="grid gap-3">
          {departments.map((d) => {
            const isOpen = openId === d.id;
            return (
              <div key={d.id} className="border rounded">
                <div className="p-3 text-sm flex justify-between items-center gap-3">
                  <button
                    onClick={() => toggleDepartment(d.id)}
                    className="text-left flex-1"
                    aria-expanded={isOpen}
                  >
                    <span className="font-medium">{d.name}</span>
                    <span className="text-gray-400 ml-2">/{d.slug}</span>
                    <span className="block text-xs text-gray-500 mt-0.5">
                      {isOpen ? "Hide team" : "Manage leader & exco"}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteDepartment(d.id, d.name)}
                    disabled={deletingId === d.id}
                    className="text-red-600 text-xs underline disabled:opacity-50"
                  >
                    {deletingId === d.id ? "Deleting…" : "Delete"}
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t p-3 grid gap-4">
                    {members.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No one listed yet. Add the leader first, then the exco.
                      </p>
                    ) : (
                      <ul className="grid gap-2">
                        {members.map((m) => (
                          <li
                            key={m.id}
                            className="flex justify-between items-start gap-3 text-sm border rounded p-2"
                          >
                            <span>
                              <span className="font-medium">{m.full_name}</span>
                              <span className="block text-gray-600">
                                {m.position}
                              </span>
                              {m.phone && (
                                <span className="block text-gray-500">
                                  {m.phone}
                                </span>
                              )}
                            </span>
                            <button
                              onClick={() => handleDeleteMember(m.id, m.full_name)}
                              className="text-red-600 text-xs underline shrink-0"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <form
                      onSubmit={handleAddMember}
                      className="grid gap-2 max-w-md"
                    >
                      <p className="text-sm font-medium">Add to this team</p>
                      <input
                        className="border rounded px-3 py-2"
                        placeholder="Full name"
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        required
                      />
                      <input
                        className="border rounded px-3 py-2"
                        placeholder="Position (e.g. Leader, Secretary)"
                        list="position-options"
                        value={memberPosition}
                        onChange={(e) => setMemberPosition(e.target.value)}
                        required
                      />
                      <datalist id="position-options">
                        {COMMON_POSITIONS.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                      <input
                        className="border rounded px-3 py-2"
                        placeholder="Phone number"
                        type="tel"
                        inputMode="tel"
                        value={memberPhone}
                        onChange={(e) => setMemberPhone(e.target.value)}
                      />
                      <button
                        disabled={savingMember}
                        className="bg-black text-white rounded px-4 py-2 font-medium disabled:opacity-50"
                      >
                        {savingMember ? "Saving…" : "Add to team"}
                      </button>
                      {memberError && (
                        <p className="text-red-600 text-sm">{memberError}</p>
                      )}
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AdminGuard>
  );
}
