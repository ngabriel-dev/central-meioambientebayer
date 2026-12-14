import { BISelect } from "./BIControls";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useBIParam } from "@/lib/bi-search";
import type { AnalysisRow } from "@/lib/analytics";
export function useMovementFilters(prefix: "bi" | "out" | "treatment") {
  const [month, setMonth] = useBIParam(`${prefix}Month`);
  const [year, setYear] = useBIParam(`${prefix}Year`);
  const [destination, setDestination] = useBIParam(`${prefix}Destination`, "todos");
  return { month, year, destination, setMonth, setYear, setDestination };
}
export function MTRFilters({
  rows,
  filters,
}: {
  rows: AnalysisRow[];
  filters: ReturnType<typeof useMovementFilters>;
}) {
  const years = [...new Set(rows.map((r) => r.date.slice(0, 4)).filter(Boolean))].sort().reverse();
  const destinations = [...new Set(rows.map((r) => r.destination))].sort();
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <BISelect
        label="Mês"
        value={filters.month || "todos"}
        onChange={(v) => filters.setMonth(v === "todos" ? "" : v)}
        options={[
          { value: "todos", label: "Todos os meses" },
          ...Array.from({ length: 12 }, (_, i) => ({
            value: String(i + 1).padStart(2, "0"),
            label: new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(
              new Date(Date.UTC(2024, i, 1)),
            ),
          })),
        ]}
      />
      <BISelect
        label="Ano"
        value={filters.year || "todos"}
        onChange={(v) => filters.setYear(v === "todos" ? "" : v)}
        options={[
          { value: "todos", label: "Todos os anos" },
          ...years.map((y) => ({ value: y, label: y })),
        ]}
      />
      <BISelect
        label="Destinação"
        value={filters.destination}
        onChange={filters.setDestination}
        options={[
          { value: "todos", label: "Todas" },
          ...destinations.map((d) => ({ value: d, label: d })),
        ]}
      />
    </div>
  );
}
