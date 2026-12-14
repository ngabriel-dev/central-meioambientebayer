import { useNavigate, useSearch } from "@tanstack/react-router";
const searchKeys = [
  "tab",
  "analysis",
  "biMonth",
  "biYear",
  "biQ",
  "biDestination",
  "outMonth",
  "outYear",
  "outDestination",
  "treatmentMonth",
  "treatmentYear",
  "treatmentQ",
  "treatmentDestination",
  "reportSource",
  "reportFrom",
  "reportTo",
  "reportResidue",
  "reportGroup",
  "reportDestination",
] as const;
export function parseBISearch(raw: Record<string, unknown>) {
  const result: Partial<Record<(typeof searchKeys)[number], string>> = {};
  for (const key of searchKeys) {
    if (typeof raw[key] === "string" && raw[key]) result[key] = raw[key] as string;
  }
  return result;
}
export function useBIParam(
  key: keyof ReturnType<typeof parseBISearch>,
  fallback = "",
): [string, (v: string) => void] {
  const search = useSearch({ from: "/" });
  const navigate = useNavigate({ from: "/" });
  return [
    search[key] ?? fallback,
    (v: string) => {
      void navigate({
        to: ".",
        search: (prev) => ({ ...prev, [key]: v || undefined }),
        replace: true,
      });
    },
  ];
}
