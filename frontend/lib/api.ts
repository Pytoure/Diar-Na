// Appels à l'API depuis le navigateur : erreurs transformées en messages lisibles.
export class ApiClientError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, headers, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiClientError(0, "Pas de connexion. Vérifie ton réseau et réessaie.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiClientError(res.status, (data as { error?: string }).error || "Une erreur est survenue");
  return data as T;
}

export const imageUrl = (id: string, size: "thumb" | "full" = "full") => `/api/images/${id}${size === "thumb" ? "?size=thumb" : ""}`;
