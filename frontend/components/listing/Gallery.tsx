"use client";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { imageUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

// Galerie à glisser (mobile) avec flèches et miniatures (ordinateur).
export default function Gallery({ images, alt, sold }: { images: string[]; alt: string; sold: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const go = (i: number) => rail.current?.scrollTo({ left: i * rail.current.clientWidth, behavior: "smooth" });

  return (
    <div className="space-y-3">
      <div className="group relative overflow-hidden rounded-3xl bg-secondary">
        <div
          ref={rail}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto md:aspect-[4/3]"
        >
          {images.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- photo déjà optimisée par notre API
            <img
              key={id}
              src={imageUrl(id)}
              alt={`${alt} (photo ${i + 1})`}
              className={cn("size-full shrink-0 snap-center object-contain", sold && "grayscale")}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
              draggable={false}
            />
          ))}
        </div>
        {images.length > 1 && (
          <>
            <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
              {index + 1}/{images.length}
            </span>
            {index > 0 && (
              <button onClick={() => go(index - 1)} className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow group-hover:flex" aria-label="Photo précédente">
                <ChevronLeft className="size-5" />
              </button>
            )}
            {index < images.length - 1 && (
              <button onClick={() => go(index + 1)} className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow group-hover:flex" aria-label="Photo suivante">
                <ChevronRight className="size-5" />
              </button>
            )}
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
              {images.map((id, i) => <span key={id} className={cn("size-1.5 rounded-full transition", i === index ? "bg-white" : "bg-white/50")} />)}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="hidden gap-2 md:flex">
          {images.map((id, i) => (
            <button key={id} onClick={() => go(i)} className={cn("size-20 overflow-hidden rounded-xl border-2 transition", i === index ? "border-foreground" : "border-transparent opacity-70 hover:opacity-100")} aria-label={`Voir la photo ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl(id, "thumb")} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
