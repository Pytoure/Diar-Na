/** N'autorise que les redirections internes après connexion (pas d'URL externe dans ?next=). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return /^\/[\w\-./?=&%#]*$/.test(next) ? next : "/";
}
