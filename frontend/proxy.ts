import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { sessionSecret } from "@/lib/secret";

// Garde des pages : les espaces personnels exigent une session valide (signature vérifiée ici,
// révocation vérifiée côté serveur). Les pages de connexion renvoient ailleurs si on est déjà connecté.
const PRIVATE = ["/ajouter-annonce", "/modifier-annonce", "/mes-annonces", "/mon-compte"];
const AUTH_PAGES = ["/connexion", "/inscription"];

async function isLoggedIn(req: NextRequest) {
  const token = req.cookies.get("dn_session")?.value;
  const secret = sessionSecret();
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const logged = await isLoggedIn(req);
  if (!logged && PRIVATE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = new URL("/connexion", req.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (logged && AUTH_PAGES.includes(pathname)) return NextResponse.redirect(new URL("/", req.url));
  // Espace admin : session obligatoire (le rôle admin est vérifié côté serveur à chaque page).
  if (!logged && pathname.startsWith("/admin") && pathname !== "/admin/connexion") {
    const url = new URL("/admin/connexion", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/ajouter-annonce", "/modifier-annonce/:path*", "/mes-annonces", "/mon-compte", "/connexion", "/inscription", "/admin", "/admin/:path*"],
};
