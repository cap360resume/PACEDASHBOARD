import { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export type PillTab = { id: string; label: string; count?: number };

export function PillTabs({
  tabs,
  active,
  onChange,
  right,
  search,
  onSearch,
  searchPlaceholder = "Search…",
}: {
  tabs: PillTab[];
  active: string;
  onChange: (id: string) => void;
  right?: ReactNode;
  search?: string;
  onSearch?: (v: string) => void;
  searchPlaceholder?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-neutral-950 px-3 py-2.5 text-neutral-300 shadow-[var(--shadow-card)] overflow-x-auto">
      <div className="flex items-center gap-1.5 shrink-0">
        {tabs.map((t) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                on
                  ? "bg-lime-400 text-neutral-950 shadow-sm"
                  : "text-neutral-300 hover:text-white hover:bg-neutral-800"
              }`}
            >
              {t.label}
              {typeof t.count === "number" && (
                <span className={`ml-1.5 text-xs ${on ? "text-neutral-800" : "text-neutral-500"}`}>
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex-1" />
      {onSearch && (
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />
          <Input
            value={search ?? ""}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-8 h-8 w-64 bg-neutral-900 border-neutral-800 text-neutral-200 placeholder:text-neutral-500 focus-visible:ring-lime-400/40"
          />
        </div>
      )}
      {right}
    </div>
  );
}
