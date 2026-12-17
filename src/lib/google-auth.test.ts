import { afterEach, describe, expect, it, vi } from "vitest";
import { signInWithGoogle } from "./google-auth";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithOAuth: vi.fn() } },
}));
vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth: vi.fn() } },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("Google sign-in after export", () => {
  it("uses the owner's backend and a public same-origin return URL", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://veezsgxcuhpppxbzdecl.supabase.co");
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: "google", url: "https://accounts.google.com/" }, error: null,
    });
    expect(await signInWithGoogle()).toEqual({ error: null, redirected: true });
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google", options: { redirectTo: window.location.origin },
    });
    expect(lovable.auth.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("keeps managed Google sign-in for this Cloud backend", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://ilqhmdyjrstajgnfyjyg.supabase.co");
    vi.mocked(lovable.auth.signInWithOAuth).mockResolvedValue({ error: null, redirected: true });
    await signInWithGoogle();
    expect(lovable.auth.signInWithOAuth).toHaveBeenCalledWith("google", {
      redirect_uri: window.location.origin,
    });
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("returns external provider errors instead of reporting a redirect", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://veezsgxcuhpppxbzdecl.supabase.co");
    const error = new Error("Provider is not enabled");
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: "google", url: null }, error,
    } as Awaited<ReturnType<typeof supabase.auth.signInWithOAuth>>);
    expect(await signInWithGoogle()).toEqual({ error, redirected: false });
  });
});