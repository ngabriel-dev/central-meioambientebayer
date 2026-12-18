import { aggregate, type AnalysisRow } from './analytics';
import { effectiveRecords, mtrCount, validMTRs } from './mtr-records';

export type ReportSource = 'saidas' | 'incineracao' | 'coprocessamento';
export const reportLabels: Record<ReportSource,string> = {
  saidas:'Saídas MTR', incineracao:'Incineração', coprocessamento:'Coprocessamento',
};
export function movementReport(rows: AnalysisRow[], source: ReportSource, filters: {
  from:string; to:string; residue:string; destination:string; group:string;
}) {
  const eligible = source === 'saidas' ? validMTRs(rows) : effectiveRecords(rows);
  const filtered = eligible.filter(r =>
    (!filters.from || (!!r.date && r.date >= filters.from)) &&
    (!filters.to || (!!r.date && r.date <= filters.to)) &&
    (filters.residue === 'todos' || String(r.raw['residuo'] ?? r.category) === filters.residue) &&
    (filters.destination === 'todos' || r.destination === filters.destination));
  const residues=filtered.map(r=>({...r,category:String(r.raw['residuo']??r.category)}));
  return {
    rows:filtered,
    weight:filtered.reduce((sum,r)=>sum+r.weight,0),
    volume:filtered.reduce((sum,r)=>sum+r.volume,0),
    mtrs:mtrCount(filtered),
    fers:new Set(filtered.map(r=>String(r.raw['fer']??'').trim()).filter(Boolean)).size,
    undated:filtered.filter(r=>!r.date).length,
    periods:aggregate(residues,filters.group,'peso'),
    residues:aggregate(residues,'categoria','peso'),
  };
}

export function reportDetailRows(rows:AnalysisRow[]) {
  return rows.map(r=>({
    Data:r.date, MTR:String(r.raw['mtr']??''), FER:String(r.raw['fer']??''),
    'Tipo de resíduo':String(r.raw['residuo']??r.category),
    'Descrição do material':String(r.raw['descricao']??''),
    Destinação:r.destination, 'Peso (kg)':r.weight, 'Volume (m³)':r.volume,
    Unidades:r.raw['unidades']??'', Situação:r.status,
    Observações:String(r.raw['observacao']??''),
    Detalhes:JSON.stringify(r.raw['detalhes']??{}),
  }));
}