export type Source = 'saidas' | 'coletas' | 'organicos' | 'incineracao' | 'coprocessamento';
export type Metric = 'peso' | 'volume' | 'quantidade' | 'atributo';
export interface AnalysisRow { id: string; date: string; category: string; destination: string; status: string; weight: number; volume: number; attributes: Record<string, unknown>; raw: Record<string, unknown> }
export function localDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function periodKey(date: string, period: string) {
 if (!date) return 'Sem data';
 if (period === 'mes') return date.slice(0,7);
 if (period !== 'semana') return date;
 const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7)); return d.toISOString().slice(0,10);
}
export function quantityValues(value: number, unit: string) {
 if (!Number.isFinite(value) || value < 0) throw new Error('Informe uma quantidade válida.');
 return { peso_kg: ['kg','ton','g'].includes(unit) ? value*(unit==='ton'?1000:unit==='g'?0.001:1) : null, volume_m3: unit==='m³'?value:null };
}
export function metricValue(row: AnalysisRow, metric: Metric, attributeId?: string | null) {
 if (metric==='quantidade') return 1;
 if (metric==='peso') return row.weight;
 if (metric==='volume') return row.volume;
 const v = attributeId ? row.attributes[attributeId] : null; return typeof v==='number' && Number.isFinite(v) ? v : 0;
}
export function aggregate(rows: AnalysisRow[], dimension: string, metric: Metric, attributeId?: string | null) {
 const grouped = new Map<string,number>();
 const documents = new Map<string,Set<string>>();
 for (const r of rows) {
  const key = dimension==='dia'||dimension==='semana'||dimension==='mes' ? periodKey(r.date,dimension) : dimension==='destino'?r.destination:dimension==='categoria'?r.category:dimension==='situacao'?r.status:String(r.attributes[dimension] ?? 'Não informado');
  const mtr=String(r.raw['mtr']??'').trim();
  if(metric==='quantidade'&&mtr){const seen=documents.get(key)??new Set<string>();if(seen.has(mtr))continue;seen.add(mtr);documents.set(key,seen);}
  grouped.set(key,(grouped.get(key)??0)+metricValue(r,metric,attributeId));
 }
 return Array.from(grouped,([name,value])=>({name,value})).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
export function receivedRows(rows: AnalysisRow[], source: Source) {
 if(source==='saidas')return rows.filter(r=>r.status==='Recebido');
 return rows.filter(r=>{
  if(r.status==='Cancelado')return false;
  const mtr=String(r.raw['mtr']??'').trim();
  return mtr ? r.status==='Recebido'&&!!r.date : r.status==='Salvo (não emitido)'||r.status==='Recebido';
 });
}
