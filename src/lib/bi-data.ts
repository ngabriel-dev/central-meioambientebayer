import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import type { AnalysisRow, Source } from './analytics';
export type Saida = Tables<'residuos_mtr'>;
export type Attribute = Tables<'saida_atributos'>;
export type Panel = Tables<'analise_paineis'>;
async function allRows(table: 'residuos_mtr'|'collections'|'organicos_historico'|'incineracao_pallets') {
 const result: Record<string,unknown>[]=[];
 for (let offset=0;;offset+=1000) {
  const {data,error}=await supabase.from(table).select('*').order(table==='incineracao_pallets'?'pallet':'id').range(offset,offset+999);
  if(error) throw error;
  result.push(...data); if(data.length<1000) return result;
 }
}
export async function loadBI() {
 const [saidas,coletas,organicos,incineracao,attrs,panels]=await Promise.all([allRows('residuos_mtr'),allRows('collections'),allRows('organicos_historico'),allRows('incineracao_pallets'),supabase.from('saida_atributos').select('*').order('created_at'),supabase.from('analise_paineis').select('*').order('created_at')]);
 if(attrs.error) throw attrs.error; if(panels.error) throw panels.error;
 const convert=(rows:Record<string,unknown>[],source:Source):AnalysisRow[]=>rows.map(r=>({
  id:String(r['id']??r['pallet']),date:String(r['data']??r['collection_date']??''),
  category:String(r['categoria_residuo']??r['residuo']??r['item_name']??`Pallet ${r['pallet']}`),destination:String(r['destino']??r['local_coleta']??'Não informado'),status:String(r['situacao']??'Recebido'),
  weight:Number(r['peso_kg']??r['weight_kg']??r['peso_sem_tara_kg']??0),volume:Number(source==='organicos'?r['volume_compostado']??0:r['volume_m3']??0),
  attributes:(r['atributos']??{}) as Record<string,unknown>,raw:r
 }));
 return { sources:{saidas:convert(saidas,'saidas'),coletas:convert(coletas,'coletas'),organicos:convert(organicos,'organicos'),incineracao:convert(incineracao,'incineracao')}, attributes:attrs.data,panels:panels.data };
}
export const biQuery={queryKey:['bi-data'],queryFn:loadBI,staleTime:0};
