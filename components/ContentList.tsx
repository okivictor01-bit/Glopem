"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type ContentType = "sermon" | "event" | "announcement" | "testimony" | "devotional";

interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  description: string | null;
  media_url: string | null;
  event_date: string | null;
  event_end_date: string | null;
  location: string | null;
  speaker: string | null;
  created_at: string;
}

const TZ = "Africa/Lagos";

function formatEventWhen(startIso: string, endIso: string | null) {
  const start = new Date(startIso);
  const dateOpts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  };
  const timeOpts: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: TZ,
  };
  const d = (x: Date) => x.toLocaleDateString("en-GB", dateOpts);
  const t = (x: Date) => x.toLocaleTimeString("en-US", timeOpts);

  if (!endIso) return `${d(start)}, ${t(start)}`;

  const end = new Date(endIso);
  if (d(start) === d(end)) {
    return `${d(start)}, ${t(start)} – ${t(end)}`;
  }
  return `${d(start)}, ${t(start)} – ${d(end)}, ${t(end)}`;
}

export default function ContentList({
  type,
  limit = 10,
}: {
  type: ContentType;
  limit?: number;
}) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchItems() {
      let query = supabase
        .from("content_items")
        .select("*")
        .eq("type", type)
        .eq("status", "published");

      if (type === "event") {
        // Fetch more, then drop finished events and sort soonest first.
        query = query.order("event_date", { ascending: true, nullsFirst: false }).limit(100);
      } else {
        query = query.order("created_at", { ascending: false }).limit(limit);
      }

      const { data, error } = await query;

      if (isMounted) {
        if (!error && data) {
          let list = data as ContentItem[];
          if (type === "event") {
            const now = Date.now();
            list = list
              .filter((it) => {
                const last = it.event_end_date ?? it.event_date;
                return !last || new Date(last).getTime() >= now;
              })
              .slice(0, limit);
          }
          setItems(list);
        }
        setLoading(false);
      }
    }

    fetchItems();
    return () => {
      isMounted = false;
    };
  }, [type, limit]);

  if (loading) return <p className="text-sm text-gray-500">Loading…</p>;
  if (items.length === 0)
    return <p className="text-sm text-gray-500">Nothing here yet.</p>;

  return (
    <div className="grid gap-5">
      {items.map((item) => (
        <div key={item.id} className="pl-4 border-l-2 border-gray-200">
          <h3 className="font-serif text-lg">{item.title}</h3>
          {item.speaker && (
            <p className="text-sm text-gray-500">{item.speaker}</p>
          )}
          {item.event_date && (
            <p className="text-sm text-gray-500">
              {formatEventWhen(item.event_date, item.event_end_date)}
            </p>
          )}
          {item.location && (
            <p className="text-sm text-gray-500">{item.location}</p>
          )}
          {item.description && (
            <p className="mt-2 text-gray-700">{item.description}</p>
          )}
          {item.media_url && (
            <a
              href={item.media_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2 text-sm font-medium underline"
            >
              {type === "sermon" ? "Watch or listen" : "Learn more"}
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
