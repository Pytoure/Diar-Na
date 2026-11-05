"use client";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

// Ouvre WhatsApp et compte le contact (sans retarder l'ouverture).
export default function ContactButton({ id, href }: { id: string; href: string }) {
  return (
    <Button asChild size="lg" className="w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          try {
            fetch(`/api/annonces/${id}/contact`, { method: "POST", keepalive: true, credentials: "same-origin" });
          } catch {}
        }}
      >
        <MessageCircle /> Contacter sur WhatsApp
      </a>
    </Button>
  );
}
