import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SITE_BUCKET = "site-images";

const isExternal = (p: string) => /^https?:\/\//i.test(p);

/** URL direta do bucket, usada quando a URL assinada não está disponível (bucket público). */
const publicUrl = (path: string, bucket: string) =>
  supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

/**
 * Gera URLs para as fotos do site.
 * Tenta URL assinada (bucket privado) e cai para a URL pública quando ela não é liberada.
 */
export const useSignedUrls = (paths: string[], bucket = SITE_BUCKET) => {
  const key = paths.slice().sort().join("|");
  return useQuery({
    queryKey: ["signed-urls", bucket, key],
    enabled: paths.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: async (): Promise<Record<string, string>> => {
      const map: Record<string, string> = {};
      const internal: string[] = [];
      paths.forEach((p) => {
        if (!p) return;
        if (isExternal(p)) map[p] = p;
        else internal.push(p);
      });
      if (!internal.length) return map;

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrls(internal, 60 * 60);

      if (error || !data) {
        internal.forEach((p) => {
          map[p] = publicUrl(p, bucket);
        });
        return map;
      }

      (data as Array<{ path?: string; signedUrl?: string }>).forEach((d) => {
        if (d?.path && d?.signedUrl) map[d.path] = d.signedUrl;
      });
      internal.forEach((p) => {
        if (!map[p]) map[p] = publicUrl(p, bucket);
      });
      return map;
    },
  });
};

/** Envia um arquivo para o bucket do site e devolve o caminho salvo. */
export const uploadSiteImage = async (file: File, folder: string) => {
  const path = `${folder}/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
  const { error } = await supabase.storage.from(SITE_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
};
