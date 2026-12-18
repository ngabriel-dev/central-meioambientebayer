import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { Attribute } from '@/lib/bi-data';
import { localDate,quantityValues } from '@/lib/analytics';
import type { AnalysisRow } from '@/lib/analytics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BISelect } from './BIControls';
import { toast } from 'sonner';
export function SaidaForm({attributes,row,onSaved}:{attributes:Attribute[];row?:AnalysisRow;onSaved:()=>void}) {
 const raw=row?.raw;
 const [date,setDate]=useState(row?.date??localDate());
 const [mtr,setMtr]=useState(String(raw?.['mtr']??''));
 const [residue,setResidue]=useState(String(raw?.['residuo']??''));
 const [category,setCategory]=useState(row?.category??'');
 const [destination,setDestination]=useState(String(raw?.['destino']??''));
 const [status,setStatus]=useState(row?.status??'Recebido');
 const [unit,setUnit]=useState(String(raw?.['unidade']??'kg'));
 const [amount,setAmount]=useState(String(raw?.['quantidade']??''));
 const [treatment,setTreatment]=useState(String(raw?.['tecnologia_destinacao']??''));
 const [transport,setTransport]=useState(String(raw?.['transportador']??''));
 const [notes,setNotes]=useState(String(raw?.['observacao']??''));
 const [values,setValues]=useState<Record<string,string>>(Object.fromEntries(Object.entries(row?.attributes??{}).map(([k,v])=>[k,String(v)])));
 const [busy,setBusy]=useState(false);
 async function save(e:React.FormEvent) {
  e.preventDefault();setBusy(true);
  try {
   const {data:user,error:authError}=await supabase.auth.getUser(); if(authError||!user.user) throw new Error('Entre novamente para salvar.');
   const quantity=Number(amount.replace(',','.'));if(!amount.trim())throw new Error('Informe a quantidade.');
   const attrs:Record<string,Json>={};
   for(const field of attributes) {const value=values[field.id]?.trim();if(!value)continue; if(field.tipo==='numero'){const n=Number(value.replace(',','.'));if(!Number.isFinite(n))throw new Error(`Número inválido: ${field.nome}`);attrs[field.id]=n;}else attrs[field.id]=value;}
   const payload={data:date,mtr:mtr.trim(),residuo:residue.trim(),categoria_residuo:category.trim()||residue.trim(),destino:destination.trim(),situacao:status,unidade:unit,quantidade:quantity,...quantityValues(quantity,unit),tecnologia_destinacao:treatment.trim(),transportador:transport.trim(),observacao:notes.trim()||null,atributos:attrs};
   const result=row?await supabase.from('residuos_mtr').update(payload).eq('id',Number(row.id)):await supabase.from('residuos_mtr').insert({...payload,origem:'app',user_id:user.user.id});
   if(result.error)throw result.error;toast.success(row?'Saída atualizada.':'Saída registrada.');onSaved();
  } catch(e){toast.error(e instanceof Error?e.message:'Não foi possível salvar.');}finally{setBusy(false);}
 }
 return <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
  <div><Label htmlFor="out-date">Data de emissão</Label><Input id="out-date" type="date" value={date} onChange={e=>setDate(e.target.value)} required /></div>
  <div><Label htmlFor="out-mtr">MTR</Label><Input id="out-mtr" value={mtr} onChange={e=>setMtr(e.target.value)} required /></div>
  <div><Label htmlFor="out-residue">Resíduo</Label><Input id="out-residue" value={residue} onChange={e=>setResidue(e.target.value)} required /></div>
  <div><Label htmlFor="out-category">Categoria</Label><Input id="out-category" value={category} onChange={e=>setCategory(e.target.value)} /></div>
  <div><Label htmlFor="out-destination">Destino</Label><Input id="out-destination" value={destination} onChange={e=>setDestination(e.target.value)} required /></div>
  <BISelect label="Situação" value={status} onChange={setStatus} options={['Recebido','Salvo (não emitido)','Cancelado'].map(v=>({value:v,label:v==='Salvo (não emitido)'?'Pendente / salvo (não emitido)':v}))} />
  <div><Label htmlFor="out-amount">Quantidade recebida</Label><Input id="out-amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} required /></div>
  <BISelect label="Unidade" value={unit} onChange={setUnit} options={['kg','ton','g','m³','un'].map(v=>({value:v,label:v}))} />
  <div><Label htmlFor="out-treatment">Tratamento no destino</Label><Input id="out-treatment" value={treatment} onChange={e=>setTreatment(e.target.value)} /></div>
  <div><Label htmlFor="out-transport">Transportador</Label><Input id="out-transport" value={transport} onChange={e=>setTransport(e.target.value)} /></div>
  {attributes.map(a=><div key={a.id}><Label htmlFor={a.id}>{a.nome}</Label><Input id={a.id} type={a.tipo==='data'?'date':'text'} inputMode={a.tipo==='numero'?'decimal':'text'} value={values[a.id]??''} onChange={e=>setValues({...values,[a.id]:e.target.value})} /></div>)}
  <div className="sm:col-span-2"><Label htmlFor="out-notes">Observação</Label><Textarea id="out-notes" value={notes} onChange={e=>setNotes(e.target.value)} /></div>
  <Button type="submit" className="sm:col-span-2" disabled={busy}>{busy?'Salvando…':'Salvar saída'}</Button>
 </form>;
}
