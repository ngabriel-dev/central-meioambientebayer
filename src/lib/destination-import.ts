import * as XLSX from "xlsx";
export type Treatment = "incineracao" | "coprocessamento";
export interface ImportRow {
  id?: string | null;
  data: string | null;
  fer: string | null;
  mtr: string | null;
  residuo: string;
  descricao: string | null;
  destino: string | null;
  peso_kg: number;
  unidades: number | null;
  situacao: string;
  detalhes: Record<string, string | number | null>;
  origem: string;
}
export interface SheetRow {
  line: number;
  cells: unknown[];
  pallet: string | null;
}
export interface ImportSheet {
  name: string;
  headers: string[];
  rows: SheetRow[];
  spans?: Record<number, number>;
}
export type Mapping = Record<string, string>;
export const importFields = [
  ["id", "ID do registro (para atualizar)"],
  ["data", "Data"],
  ["fer", "FER (registro interno)"],
  ["mtr", "MTR oficial"],
  ["residuo", "Tipo de resíduo"],
  ["descricao", "Descrição do material"],
  ["peso_kg", "Peso (kg)"],
  ["unidades", "Quantidade de unidades"],
  ["pallet", "Palete"],
  ["situacao", "Situação"],
  ["destino", "Destinação"],
  ["acondicionamento", "Acondicionamento"],
  ["estado_fisico", "Estado físico"],
  ["centro_custo", "Centro de custo"],
] as const;
const norm = (v: unknown) =>
  String(v ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function spreadsheetNumber(v: unknown) {
  if (typeof v === "number") return v;
  if (v == null || String(v).trim() === "") return NaN;
  let s = String(v)
    .trim()
    .replace(/\s|kg$/gi, "");
  if (s.includes(",")) s = s.replaceAll(".", "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replaceAll(".", "");
  return Number(s);
}
export function spreadsheetDate(v: unknown): string | null {
  if (v == null || v === "") return null;
  let y: number, m: number, d: number;
  if (typeof v === "number") {
    const p = XLSX.SSF.parse_date_code(v);
    if (!p) return null;
    ({ y, m, d } = p);
  } else if (v instanceof Date) {
    y = v.getFullYear();
    m = v.getMonth() + 1;
    d = v.getDate();
  } else {
    const s = String(v).trim();
    let p = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (p) {
      y = Number(p[1]);
      m = Number(p[2]);
      d = Number(p[3]);
    } else {
      p = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
      if (!p) return null;
      d = Number(p[1]);
      m = Number(p[2]);
      y = Number(p[3]);
    }
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
    ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    : null;
}
export function readSheets(buffer: ArrayBuffer): ImportSheet[] {
  const wb = XLSX.read(buffer, { type: "array", codepage: 65001 });
  return wb.SheetNames.map((name) => {
    const cells = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
      header: 1,
      defval: null,
      blankrows: true,
      range: 0,
    });
    const header = cells.findIndex(
      (r) => r.some((c) => norm(c) === "data") && r.some((c) => norm(c).includes("peso")),
    );
    if (header < 0) throw new Error(`Não identifiquei cabeçalhos de Data e Peso na aba ${name}.`);
    const headers = (cells[header] ?? []).map(
      (v, i) => String(v ?? "").trim() || `Coluna ${i + 1}`,
    );
    let pallet: string | null = null;
    const rows: SheetRow[] = [];
    for (let i = 0; i < cells.length; i++) {
      const r = cells[i] ?? [];
      const p = r.find((c) => /^pallet\s+\d+/i.test(String(c ?? "").trim()));
      if (p) pallet = String(p).trim();
      if (
        i <= header ||
        r.every((c) => c == null || c === "") ||
        r.some((c) => norm(c) === "data") ||
        r.some((c) => /\btotal\b/.test(norm(c)) || norm(c) === "tara pallet") ||
        r.some((_, c) => {
          const cell = wb.Sheets[name]?.[XLSX.utils.encode_cell({ r: i, c })];
          const ri = headers.findIndex(
            (h) => norm(h) === "tipo de residuo" || norm(h) === "residuo",
          );
          return (
            cell?.f &&
            /^SUM\(/i.test(cell.f) &&
            !(typeof r[ri] === "string" && String(r[ri]).trim()) &&
            !(typeof r[ri + 1] === "string" && String(r[ri + 1]).trim())
          );
        })
      )
        continue;
      rows.push({ line: i + 1, cells: r, pallet });
    }
    const spans = Object.fromEntries(
      (wb.Sheets[name]?.["!merges"] ?? [])
        .filter((m) => m.s.r === header)
        .map((m) => [m.s.c, m.e.c]),
    );
    return { name, headers, rows, spans };
  });
}
export function autoMapping(sheet: ImportSheet): Mapping {
  const aliases: Record<string, string[]> = {
    id: ["id do registro", "id"],
    data: ["data", "data da saida"],
    fer: ["fer"],
    mtr: ["mtr", "numero da mtr"],
    residuo: ["tipo de residuo", "residuo"],
    descricao: ["descricao", "descricao do material"],
    peso_kg: ["peso", "peso (kg)", "peso em quilogramas"],
    unidades: ["quantidade", "quantidade de unidades"],
    pallet: ["palete", "pallet"],
    situacao: ["situacao", "status"],
    destino: ["destinacao", "destino"],
    acondicionamento: ["acondicionamento"],
    estado_fisico: ["estado fisico"],
    centro_custo: ["centro de custo"],
  };
  return Object.fromEntries(
    importFields.map(([field]) => [
      field,
      String(sheet.headers.findIndex((h) => aliases[field]?.includes(norm(h)))),
    ]),
  );
}
export function importKey(r: ImportRow) {
  return JSON.stringify([
    r.data,
    r.fer?.trim() || null,
    r.mtr?.trim() || null,
    r.residuo.trim().toLowerCase(),
    r.descricao?.trim().toLowerCase() || "",
    r.destino?.trim().toLowerCase() || "",
    r.peso_kg,
    r.unidades,
    r.detalhes["pallet"] ?? null,
  ]);
}
function comparableRow(r: ImportRow) {
  return JSON.stringify([
    importKey(r),
    r.situacao,
    r.detalhes["acondicionamento"] ?? null,
    r.detalhes["estado_fisico"] ?? null,
    r.detalhes["centro_custo"] ?? null,
  ]);
}
export function previewImport(
  sheet: ImportSheet,
  mapping: Mapping,
  origin: string,
  existing: ImportRow[] = [],
) {
  const accepted: { line: number; row: ImportRow; warnings: string[] }[] = [];
  const errors: { line: number; error: string }[] = [];
  let ignored = 0;
  const keys = new Set(existing.map(importKey));
  const existingById = new Map(existing.filter((r) => r.id).map((r) => [r.id, r]));
  for (const entry of sheet.rows) {
    const get = (field: string) => {
      const i = Number(mapping[field] ?? "-1");
      const end = sheet.spans?.[i] ?? i;
      return entry.cells
        .slice(i, end + 1)
        .reverse()
        .find((v) => v !== null && v !== undefined && v !== "");
    };
    const string = (field: string) => String(get(field) ?? "").trim() || null;
    let residue = typeof get("residuo") === "string" ? string("residuo") : null;
    const residueIndex = Number(mapping["residuo"]);
    if (residueIndex >= 0 && !residue)
      residue = String(entry.cells[residueIndex + 1] ?? "").trim() || null;
    const weight = spreadsheetNumber(get("peso_kg"));
    const fer = string("fer"),
      mtr = string("mtr");
    const id = string("id");
    const rawDate = get("data");
    const date = spreadsheetDate(rawDate);
    if (!residue && !fer && !mtr) {
      ignored++;
      continue;
    }
    const problems = [];
    if (!residue) problems.push("Resíduo ausente");
    if (!Number.isFinite(weight) || weight < 0) problems.push("Peso inválido");
    if (rawDate != null && rawDate !== "" && !date) problems.push("Data inválida");
    if (mtr && !/^[\w./-]+$/.test(mtr)) problems.push("MTR inválida");
    const sheetStatus = string("situacao");
    if (sheetStatus && !["Recebido", "Salvo (não emitido)", "Cancelado"].includes(sheetStatus)) problems.push("Situação inválida");
    if (id && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) problems.push("ID do registro inválido");
    if (id && !existingById.has(id)) problems.push("ID não encontrado nesta destinação; deixe vazio para incluir novo registro");
    const units = string("unidades") ? spreadsheetNumber(get("unidades")) : null;
    if (units !== null && (!Number.isFinite(units) || units < 0))
      problems.push("Unidades inválidas");
    if (problems.length) {
      errors.push({ line: entry.line, error: problems.join("; ") });
      continue;
    }
    const row: ImportRow = {
      id,
      data: date,
      fer,
      mtr,
      residuo: residue!,
      descricao: string("descricao"),
      destino: string("destino"),
      peso_kg: weight,
      unidades: units,
      situacao: sheetStatus ?? (mtr && date ? "Recebido" : "Salvo (não emitido)"),
      detalhes: {
        pallet: entry.pallet ?? string("pallet"),
        acondicionamento: string("acondicionamento"),
        estado_fisico:
          string("estado_fisico") ??
          (String(entry.cells[Number(mapping["estado_fisico"]) + 1] ?? "").trim() || null),
        centro_custo: string("centro_custo"),
        linha: entry.line,
        aba: sheet.name,
      },
      origem: origin,
    };
    const key = importKey(row);
    if (id) {
      const previous = existingById.get(id);
      if (previous && comparableRow(previous) === comparableRow(row)) {
        ignored++;
        continue;
      }
    } else {
      if (keys.has(key)) {
        ignored++;
        continue;
      }
      keys.add(key);
    }
    const warnings = [];
    if (id) warnings.push("Atualiza o registro existente pelo ID");
    if (!date) warnings.push("Data ausente: preservada sem inventar");
    if (!fer && !mtr) warnings.push("Identificador ausente: conferir");
    if (!mtr) warnings.push("FER interno: não entra em Saídas MTR");
    accepted.push({ line: entry.line, row, warnings });
  }
  return { accepted, errors, ignored };
}
