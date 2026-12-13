"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AdminGuard from "@/components/AdminGuard";

type ContentType = "sermon" | "event" | "announcement" | "testimony" | "devotional";

export default function AdminContentPage() {
  const [type, setType] = useState<ContentType>("sermon");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventEndDate, setEventEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadItems() {
    const { data } = await supabase
      .from("content_items")
      .select("*")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
  }

  useEffect(() => {
    loadItems();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (type === "event") {
      if (!eventDate) {
        setError("Please choose when the event starts.");
        return;
      }
      if (eventEndDate && new Date(eventEndDate) <= new Date(eventDate)) {
        setError("The end must be after the start.");
        return;
      }
    }

    // datetime-local has no time zone; new Date() reads it as the browser's
    // local time (Nigeria), and toISOString() stores it correctly.
    const start =
      type === "event" && eventDate ? new Date(eventDate).toISOString() : null;
    const end =
      type === "event" && eventEndDate
        ? new Date(eventEndDate).toISOString()
        : null;

    const { error: insertError } = await supabase.from("content_items").insert({
      type,
      title,
      description,
      media_url: mediaUrl || null,
      event_date: start,
      event_end_date: end,
      location: type === "event" ? location || null : null,
      speaker: speaker || null,
      status: "published",
    });

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setTitle("");
    setDescription("");
    setMediaUrl("");
    setEventDate("");
    setEventEndDate("");
    setLocation("");
    setSpeaker("");
    loadItems();
  }

  async function handleDelete(id: string, title: string) {
    const confirmed = window.confirm(`Delete "${title}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(id);
    await supabase.from("content_items").delete().eq("id", id);
    setDeletingId(null);
    loadItems();
  }

  return (
    <AdminGuard>
    <div className="grid gap-8">
      <h1 className="text-2xl font-bold">Manage Content</h1>

      <form onSubmit={handleSubmit} className="grid gap-3 max-w-md border rounded p-4">
        <select
          className="border rounded px-3 py-2"
          value={type}
          onChange={(e) => setType(e.target.value as ContentType)}
        >
          <option value="sermon">Sermon</option>
          <option value="event">Event</option>
          <option value="announcement">Announcement</option>
          <option value="testimony">Testimony</option>
          <option value="devotional">Word for Today (Devotional)</option>
        </select>
        <input
          className="border rounded px-3 py-2"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <textarea
          className="border rounded px-3 py-2"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2"
          placeholder="Media URL (YouTube link, audio, image)"
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
        />
        {type === "sermon" && (
          <input
            className="border rounded px-3 py-2"
            placeholder="Speaker"
            value={speaker}
            onChange={(e) => setSpeaker(e.target.value)}
          />
        )}
        {type === "event" && (
          <>
            <label className="grid gap-1 text-sm font-medium">
              Starts (date and time)
              <input
                className="border rounded px-3 py-2 font-normal"
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Ends (date and time, optional)
              <input
                className="border rounded px-3 py-2 font-normal"
                type="datetime-local"
                value={eventEndDate}
                min={eventDate || undefined}
                onChange={(e) => setEventEndDate(e.target.value)}
              />
            </label>
            <input
              className="border rounded px-3 py-2"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="bg-black text-white rounded px-4 py-2 font-medium">
          Publish
        </button>
      </form>

      <div className="grid gap-2">
        {items.map((item) => (
          <div key={item.id} className="border rounded p-3 text-sm flex justify-between items-center">
            <span>
              <span className="text-xs uppercase text-gray-400 mr-2">{item.type}</span>
              {item.title}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-gray-400">{item.status}</span>
              <button
                onClick={() => handleDelete(item.id, item.title)}
                disabled={deletingId === item.id}
                className="text-red-600 text-xs underline disabled:opacity-50"
              >
                {deletingId === item.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
    </AdminGuard>
  );
}
