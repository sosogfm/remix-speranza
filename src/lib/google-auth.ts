import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

// Managed OAuth belongs to this Cloud instance, not to exported deployments
// configured with the owner's independent Supabase project.
const CLOUD_URL = "https://ilqhmdyjrstajgnfyjyg.supabase.co";

export async function signInWithGoogle() {
  const redirectTo = window.location.origin;
  const backendUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
  if (backendUrl === CLOUD_URL) {
    return lovable.auth.signInWithOAuth("google", { redirect_uri: redirectTo });
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  return { error, redirected: !error && Boolean(data.url) };
}