import { supabase } from "./supabase";

export type EdgeOptions = {
  signal?: AbortSignal;
  timeoutMs?: number; // default 15s
};

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function callEdge<TReq, TRes = unknown>(
  fnName: string,
  body: TReq,
  opts: EdgeOptions = {}
): Promise<TRes> {
  const { signal, timeoutMs = 15000 } = opts;
  const controller = !signal ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const doFetch = async (): Promise<Response> => {
    const token = await getAccessToken();
    if (!token) throw new Error("No session; please sign in.");

    const base = import.meta.env.VITE_SUPABASE_URL;
    const url = `${base}/functions/v1/${fnName}`;
    console.debug('[edge:url]', url);

    return fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: signal ?? controller?.signal,
    });
  };

  try {
    let res = await doFetch();
    if (res.status === 401) {
      await supabase.auth.refreshSession();
      res = await doFetch();
    }
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Edge ${fnName} failed ${res.status}: ${text || res.statusText}`);
    }
    return (await res.json()) as TRes;
  } finally {
    if (timer) clearTimeout(timer);
  }
}