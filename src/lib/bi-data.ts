import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import type { AnalysisRow, Source } from './analytics';
import { uniqueMovements,validMTRs } from './mtr-records';
export type Saida = Tables<'residuos_mtr'>;
export type Attribute = Tables<'saida_atributos'>;
export type Panel = Tables<'analise_paineis'>;
async function allRows(table: 'residuos_mtr'|'collections'|'organicos_historico'|'incineracao_pallets'|'destinacao_registros') {
 const result: Record<string,unknown>[]=[];
 for (let offset=0;;offset+=1000) {
  const {data,error}=await supabase.from(table).select('*').order(table==='incineracao_pallets'?'pallet':'id').range(offset,offset+999);
  if(error) throw error;
  result.push(...data); if(data.length<1000) return result;
 }
}
export async function loadBI() {
 const [saidas,coletas,organicos,incineracao,destinacoes,legacySetting,attrs,panels]=await Promise.all([allRows('residuos_mtr'),allRows('collections'),allRows('organicos_historico'),allRows('incineracao_pallets'),allRows('destinacao_registros'),supabase.from('app_settings').select('value').eq('key','incineracao_legacy_active').maybeSingle(),supabase.from('saida_atributos').select('*').order('created_at'),supabase.from('analise_paineis').select('*').order('created_at')]);
 if(legacySetting.error) throw legacySetting.error; if(attrs.error) throw attrs.error; if(panels.error) throw panels.error;
 const convert=(rows:Record<string,unknown>[],source:Source):AnalysisRow[]=>rows.map(r=>({
  id:String(r['id']??r['pallet']),date:String(r['data']??r['collection_date']??''),
  category:String(r['categoria_residuo']??r['residuo']??r['item_name']??`Pallet ${r['pallet']}`),destination:String(r['destino']??r['local_coleta']??'Não informado'),status:String(r['situacao']??'Recebido'),
  weight:Number(r['peso_kg']??r['weight_kg']??r['peso_sem_tara_kg']??0),volume:Number(r['volume_m3']??0),
  attributes:(r['atributos']??{}) as Record<string,unknown>,raw:r
 }));
 const active=destinacoes.filter(r=>!r['arquivado']);
 const base=convert(saidas,'saidas');
 const inc=convert(active.filter(r=>r['tratamento']==='incineracao'),'incineracao');
 const cop=convert(active.filter(r=>r['tratamento']==='coprocessamento'),'coprocessamento');
 return { sources:{saidas:uniqueMovements([...base,...validMTRs([...inc,...cop])]),coletas:convert(coletas,'coletas'),organicos:convert(organicos,'organicos'),incineracao:inc,coprocessamento:cop}, legacyIncineracao:convert(incineracao,'incineracao'),legacyActive:legacySetting.data?.value!==false, attributes:attrs.data,panels:panels.data };
}
export const biQuery={queryKey:['bi-data'],queryFn:loadBI,staleTime:0};
