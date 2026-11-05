"use client";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

// Graphiques du tableau de bord : une série par graphique (le titre la nomme, pas de légende),
// traits fins, grille discrète, infobulle au survol et au toucher, couleur de marque.

type Point = { date: string; value: number };
const shortDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

/** Courbe + aire sur 30 jours, avec réticule et infobulle. `unit` : « vente » → « 3 ventes ». */
export function TrendChart({ data, label, unit }: { data: Point[]; label: string; unit: string }) {
  const format = (n: number) => `${n} ${unit}${n > 1 ? "s" : ""}`;
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId();
  const W = 600, H = 180, P = { t: 12, r: 8, b: 22, l: 8 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - v / max);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const total = data.reduce((n, d) => n + d.value, 0);
  const h = hover !== null ? data[hover] : null;

  return (
    <figure className="relative">
      <figcaption className="sr-only">{label} : {total} sur {data.length} jours</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-44 w-full touch-none"
        role="img"
        aria-label={`${label}, ${data.length} derniers jours`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round((((e.clientX - r.left) / r.width) * W - P.l) / ((W - P.l - P.r) / Math.max(1, data.length - 1)));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={P.l} x2={W - P.r} y1={y(max * f)} y2={y(max * f)} stroke="var(--border)" strokeDasharray="3 4" />
        ))}
        <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} stroke="var(--border)" />
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
            {shortDate(data[i].date)}
          </text>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="var(--foreground)" strokeOpacity="0.25" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r="4.5" fill="var(--primary)" stroke="var(--background)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${(x(hover!) / W) * 100}%` }}
        >
          <p className="text-muted-foreground">{shortDate(h.date)}</p>
          <p className="font-semibold tabular-nums">{format(h.value)}</p>
        </div>
      )}
    </figure>
  );
}

/** Barres horizontales triées : la longueur porte la valeur, le texte reste en encre neutre. */
export function BarList({ items }: { items: { label: string; value: number; hint?: string }[] }) {
  const format = (n: number) => String(n);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} className="group" title={`${it.label} : ${format(it.value)}${it.hint ? ` · ${it.hint}` : ""}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{it.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{format(it.value)}{it.hint && <span className="ml-1.5 font-normal text-muted-foreground">{it.hint}</span>}</span>
          </div>
          <div className="h-2 rounded-full bg-secondary">
            <div className="h-2 rounded-full bg-primary/80 transition-[width] group-hover:bg-primary" style={{ width: `${Math.max(2, (it.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Entonnoir de conversion : chaque étape relative à la première. */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const first = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const rate = s.value / first;
        const prev = i ? s.value / Math.max(1, steps[i - 1].value) : 1;
        return (
          <li key={s.label}>
            <div className="mb-1 flex items-baseline justify-between text-sm">
              <span>{s.label}</span>
              <span className="tabular-nums"><span className="font-semibold">{s.value}</span>{i > 0 && <span className="ml-2 text-muted-foreground">{Math.round(prev * 100)} % de l&apos;étape précédente</span>}</span>
            </div>
            <div className="h-7 rounded-lg bg-secondary">
              <div className="flex h-7 items-center rounded-lg bg-primary/85 px-2 text-xs font-medium text-primary-foreground" style={{ width: `${Math.max(4, rate * 100)}%` }}>
                {rate >= 0.12 && `${Math.round(rate * 100)} %`}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
/** Carte de chaleur jour × heure (rampe séquentielle d'une seule teinte). */
export function Heatmap({ cells }: { cells: number[][] }) {
  const max = Math.max(1, ...cells.flat());
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] table-fixed border-separate border-spacing-[2px] text-[10px]">
          <thead>
            <tr>
              <th className="w-8" />
              {Array.from({ length: 24 }, (_, h) => <th key={h} className="font-normal text-muted-foreground">{h % 6 === 0 ? `${h}h` : ""}</th>)}
            </tr>
          </thead>
          <tbody>
            {cells.map((row, d) => (
              <tr key={d}>
                <th className="pr-1 text-right font-normal text-muted-foreground">{DAYS[d]}</th>
                {row.map((n, h) => (
                  <td
                    key={h}
                    onPointerEnter={() => setHover(`${DAYS[d]} ${h}h–${h + 1}h : ${n} annonce${n > 1 ? "s" : ""}`)}
                    onPointerLeave={() => setHover(null)}
                    title={`${DAYS[d]} ${h}h : ${n}`}
                    className={cn("h-5 rounded-[3px]", n === 0 && "bg-secondary")}
                    style={n ? { background: `color-mix(in oklab, var(--primary) ${Math.round(18 + (n / max) * 82)}%, var(--background))` } : undefined}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 h-4 text-xs text-muted-foreground" aria-live="polite">{hover ?? "Survole une case pour le détail · 90 derniers jours"}</p>
    </div>
  );
}
