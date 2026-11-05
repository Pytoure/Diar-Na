import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AdminNav from "@/components/admin/AdminNav";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Report } from "@/lib/server/models";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin Diar na" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/admin/connexion");
  if (user.role !== "admin") redirect("/admin/connexion?refus=1");
  await db();
  const openReports = await Report.countDocuments({ status: "ouvert" });
  return (
    <div className="flex min-h-dvh flex-col bg-secondary/40 md:flex-row">
      <aside className="sticky top-0 z-30 flex flex-col gap-4 border-b border-border bg-background p-3 md:h-dvh md:w-60 md:shrink-0 md:border-b-0 md:border-r md:p-4">
        <Link href="/admin" className="flex items-center gap-2 px-1">
          <Image src="/logo.png" alt="" width={28} height={28} />
          <span className="font-bold tracking-tight">Diar <span className="text-primary">na</span></span>
          <span className="rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-semibold uppercase text-background">Admin</span>
        </Link>
        <AdminNav openReports={openReports} nom={user.nom} />
      </aside>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
