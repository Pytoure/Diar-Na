import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { firstIssue } from "../validation";

export class ApiError extends Error {
  constructor(public status: number, message: string, public headers?: Record<string, string>) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Enveloppe d'une route : erreurs de validation → 400, ApiError → son statut, le reste → 500 sans détail. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ZodError) return json({ error: firstIssue(err) }, 400);
      if (err instanceof ApiError) return json({ error: err.message }, err.status, err.headers);
      console.error("[api]", err);
      return json({ error: "Une erreur est survenue, réessaie dans un instant." }, 500);
    }
  };
}

/** Adresse IP du client (derrière le proxy de Render / Vercel). */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/**
 * Protection CSRF : une requête qui modifie des données doit venir du site lui-même.
 * (En plus du cookie SameSite=Lax.) Un en-tête Origin d'un autre domaine est refusé.
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "Origine refusée");
  }
  if (!host || originHost !== host) throw new ApiError(403, "Origine refusée");
}

/** Lit un corps JSON borné (évite les envois géants). */
export async function readJson(req: Request, maxBytes = 20_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "Requête trop volumineuse");
  try {
    return JSON.parse(text || "{}");
  } catch {
    throw new ApiError(400, "JSON invalide");
  }
}
