import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseAnon, supabaseUrl } from "./data";

/** Cliente de Supabase con la sesión del administrador (cookies). null si no hay Supabase configurado. */
export async function supabaseServer() {
  if (!supabaseUrl || !supabaseAnon) return null;
  const store = await cookies();
  // La base es compartida con otras apps: Oliva usa su propio esquema.
  return createServerClient(supabaseUrl, supabaseAnon, {
    db: { schema: "oliva" },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Desde un Server Component no se pueden escribir cookies: proxy.ts refresca la sesión.
        }
      },
    },
  });
}

/**
 * Las cuentas son compartidas con otras apps: tener sesión no alcanza, la cuenta
 * tiene que ser miembro de Oliva.
 */
export async function esAdminDeOliva(db: NonNullable<Awaited<ReturnType<typeof supabaseServer>>>) {
  const { data } = await db.schema("public").rpc("es_miembro", { p_app: "oliva" });
  return data === true;
}
