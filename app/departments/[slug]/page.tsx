import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import churchConfig from "@/church.config";

// Cloudflare Pages requires dynamic routes to run on the Edge Runtime.
export const runtime = "edge";
// Always fetch fresh data, so changes made in the admin show up straight away.
export const dynamic = "force-dynamic";

// 0803 560 7949 -> 2348035607949 (the format wa.me links need)
function toWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);
  return digits;
}

export default async function DepartmentPage({
  params,
}: {
  params: { slug: string };
}) {
  const { data: department } = await supabase
    .from("departments")
    .select("*")
    .eq("slug", params.slug)
    .single();

  if (!department) return notFound();

  const { data: members } = await supabase
    .from("department_members")
    .select("*")
    .eq("department_id", department.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const team = members ?? [];

  return (
    <div className="max-w-2xl grid gap-10">
      <header>
        <Link href="/departments" className="text-sm underline">
          All departments
        </Link>
        <h1 className="text-4xl mt-3">{department.name}</h1>
        {department.description && (
          <p className="text-lg text-gray-700 mt-3 leading-relaxed">
            {department.description}
          </p>
        )}
      </header>

      <section>
        <h2 className="text-2xl mb-4">Leadership</h2>

        {team.length === 0 ? (
          <p className="text-gray-500">
            Leadership details will be added soon.
          </p>
        ) : (
          <ul className="border-t">
            {team.map((m) => {
              const digits = m.phone ? m.phone.replace(/[^\d+]/g, "") : "";
              const isLeader = m.position.trim().toLowerCase() === "leader";
              return (
                <li
                  key={m.id}
                  className="py-4 border-b pl-4"
                  style={{
                    borderLeft: isLeader
                      ? `3px solid ${churchConfig.theme.secondaryColor}`
                      : "3px solid transparent",
                  }}
                >
                  <p className="font-serif text-lg">{m.full_name}</p>
                  <p
                    className="text-sm font-medium"
                    style={{ color: churchConfig.theme.primaryColor }}
                  >
                    {m.position}
                  </p>
                  {m.phone && (
                    <p className="text-sm mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <a href={`tel:${digits}`} className="underline">
                        {m.phone}
                      </a>
                      <a
                        href={`https://wa.me/${toWhatsAppNumber(m.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-gray-600"
                      >
                        WhatsApp
                      </a>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
