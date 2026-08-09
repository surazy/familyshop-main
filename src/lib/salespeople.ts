import { supabase } from "@/integrations/supabase/client";

// Casts: these RPCs are added via SQL migration and not yet in the generated types.
const rpc = supabase.rpc.bind(supabase) as unknown as (
  fn: string,
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message: string } | null }>;

export async function addManualSalesperson(input: { name: string; phone?: string }) {
  const name = input.name.trim();
  if (!name) throw new Error("Name is required");
  const { data, error } = await rpc("admin_create_salesperson", {
    _name: name,
    _phone: (input.phone ?? "").trim(),
  });
  if (error) throw new Error(error.message);
  return { id: data as string };
}

export async function removeManualSalesperson(input: { userId: string }) {
  const { error } = await rpc("admin_delete_salesperson", { _user_id: input.userId });
  if (error) throw new Error(error.message);
  return { ok: true };
}
