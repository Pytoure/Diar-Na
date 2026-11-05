/** Barre de filtres en GET : partageable, fonctionne sans JavaScript. */
export default function AdminFilters({ children, action }: { children: React.ReactNode; action: string }) {
  return (
    <form action={action} className="mb-4 flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-background p-3">
      {children}
      <button type="submit" className="h-10 rounded-xl bg-foreground px-4 text-sm font-semibold text-background">Filtrer</button>
    </form>
  );
}

export function FilterSelect({ name, value, options, label }: { name: string; value?: string; options: [string, string][]; label: string }) {
  return (
    <label className="text-xs text-muted-foreground">
      <span className="mb-1 block">{label}</span>
      <select name={name} defaultValue={value ?? ""} className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function FilterSearch({ value, placeholder }: { value?: string; placeholder: string }) {
  return (
    <label className="min-w-[200px] flex-1 text-xs text-muted-foreground">
      <span className="mb-1 block">Recherche</span>
      <input type="search" name="q" defaultValue={value ?? ""} placeholder={placeholder} className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring" />
    </label>
  );
}
