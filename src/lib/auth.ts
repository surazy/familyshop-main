import { supabase } from "@/integrations/supabase/client";

export async function bootstrapSignedInUser(input: { name: string; phone: string; email: string }) {
  const { error } = await supabase.rpc("bootstrap_current_user", {
    _name: input.name ?? "",
    _phone: input.phone ?? "",
    _email: input.email ?? "",
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}
