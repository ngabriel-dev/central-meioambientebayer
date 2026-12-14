import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { biQuery } from '@/lib/bi-data';
import { useBIParam } from '@/lib/bi-search';
import { movementReport, reportDetailRows, reportLabels, type ReportSource } from '@/lib/movement-report';
import { localDate } from '@/lib/analytics';
import { formatWeight } from '@/lib/format-weight';
import { BISelect, num } from './BIControls';
import { MTRGroups } from './MTRGroups';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

export function MovementReports({source}:{source:ReportSource}) {
  const query=useQuery(biQuery);
  const [from,setFrom]=useBIParam('reportFrom');
  const [to,setTo]=useBIParam('reportTo');
  const [selectedResidue,setResidue]=useBIParam('reportResidue','todos');
  const [selectedDestination,setDestination]=useBIParam('reportDestination','todos');
  const [selectedGroup,setGroup]=useBIParam('reportGroup','mes');
  const group=['dia','semana','mes'].includes(selectedGroup)?selectedGroup:'mes';
  const rows=query.data?.sources[source]??[];
  const residues=[...new Set(rows.map(r=>String(r.raw['residuo']??r.category)))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const destinations=[...new Set(rows.map(r=>r.destination))].sort();
  const residue=residues.includes(selectedResidue)?selectedResidue:'todos';
  const destination=destinations.includes(selectedDestination)?selectedDestination:'todos';
  const report=movementReport(rows,source,{from,to,residue,destination,group});
  const invalid=!!from&&!!to&&from>to;
  function exportExcel(){
    try {
      const wb=XLSX.utils.book_new();
      const indicators=[{Fonte:reportLabels[source],De:from||'Todas as datas',Até:to||'Todas as datas',Resíduo:residue==='todos'?'Todos':residue,Destinação:destination==='todos'?'Todas':destination,'Peso total (kg)':report.weight,'Volume (m³)':report.volume,Registros:report.rows.length,'MTRs distintos':report.mtrs,'FERs internos distintos':report.fers,'Registros sem data':report.undated}];
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(indicators),'Indicadores');
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(reportDetailRows(report.rows)),'Registros');
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(report.periods.map(r=>({Período:r.name,'Peso (kg)':r.value}))),'Resumo por período');
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(report.residues.map(r=>({Resíduo:r.name,'Peso (kg)':r.value}))),'Resumo por resíduo');
      XLSX.writeFile(wb,`relatorio-${source}-${localDate()}.xlsx`);
      toast.success('Relatório exportado.');
    } catch {toast.error('Não foi possível exportar o relatório. Tente novamente.');}
  }
  if(query.isPending)return <p>Carregando dados do relatório…</p>;
  if(query.isError)return <Card className="p-6"><p>Não foi possível carregar os dados do relatório.</p><Button onClick={()=>query.refetch()}>Tentar novamente</Button></Card>;
  return <section className="space-y-4" aria-label={`Relatório de ${reportLabels[source]}`}>
    <Card className="p-6 space-y-4">
      <h3 className="text-lg font-semibold">Relatório de {reportLabels[source]}</h3>
      <p className="text-sm text-muted-foreground">{source==='saidas'?'Todos os tipos de resíduos das saídas recebidas, com data e MTR oficial. Coletas e FERs internos não entram nesses totais.':'Materiais da planilha e registros ativos desta destinação. Os FERs são internos e não são contados como MTRs oficiais. Selecione um resíduo para consultar os químicos desejados.'}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div><Label htmlFor="report-from">Data inicial</Label><Input id="report-from" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></div>
        <div><Label htmlFor="report-to">Data final</Label><Input id="report-to" type="date" value={to} onChange={e=>setTo(e.target.value)}/></div>
        <BISelect label="Resíduo do relatório" value={residue} onChange={setResidue} options={[{value:'todos',label:'Todos'},...residues.map(value=>({value,label:value}))]}/>
        <BISelect label="Destinação do relatório" value={destination} onChange={setDestination} options={[{value:'todos',label:'Todas'},...destinations.map(value=>({value,label:value}))]}/>
        <BISelect label="Agrupar relatório por" value={group} onChange={setGroup} options={[{value:'dia',label:'Diário'},{value:'semana',label:'Semanal'},{value:'mes',label:'Mensal'}]}/>
        <div className="flex items-end"><Button className="w-full" disabled={invalid||!report.rows.length} onClick={exportExcel}><Download className="w-4 h-4 mr-2"/>Exportar relatório Excel</Button></div>
      </div>
      {invalid&&<p role="alert" className="text-destructive">A data inicial deve ser anterior ou igual à data final.</p>}
      {(from||to)&&source!=='saidas'&&<p className="text-sm text-muted-foreground">Registros sem data ficam fora do intervalo selecionado. Limpe as datas para incluí-los.</p>}
    </Card>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="p-4"><p className="text-sm text-muted-foreground">Peso total do relatório</p><p className="text-2xl font-semibold text-primary" data-testid="report-weight">{formatWeight(report.weight)}</p></Card>
      <Card className="p-4"><p className="text-sm text-muted-foreground">Registros do relatório</p><p className="text-2xl font-semibold" data-testid="report-count">{report.rows.length}</p></Card>
      <Card className="p-4"><p className="text-sm text-muted-foreground">{source==='saidas'?'MTRs oficiais distintos':'FERs internos distintos'}</p><p className="text-2xl font-semibold">{source==='saidas'?report.mtrs:report.fers}</p></Card>
      <Card className="p-4"><p className="text-sm text-muted-foreground">{source==='saidas'?'Volume separado (m³)':'Registros sem data'}</p><p className="text-2xl font-semibold">{source==='saidas'?num(report.volume):report.undated}</p></Card>
    </div>
    {!report.rows.length?<Card className="p-6 text-muted-foreground">Nenhum registro para os filtros selecionados.</Card>:<>
      <Card className="p-6 min-w-0"><h4 className="font-semibold mb-3">Peso por período (kg)</h4><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.periods}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip formatter={v=>`${num(Number(v))} kg`}/><Bar dataKey="value" name="Peso (kg)" fill="var(--primary)"/></BarChart></ResponsiveContainer></div></Card>
      <Card className="p-6"><h4 className="font-semibold mb-3">Resumo completo por resíduo</h4><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="py-2">Resíduo</th><th className="py-2 text-right whitespace-nowrap">Peso (kg)</th></tr></thead><tbody>{report.residues.map(r=><tr key={r.name} className="border-b"><td className="py-2 pr-3">{r.name}</td><td className="py-2 text-right whitespace-nowrap">{num(r.value)}</td></tr>)}</tbody></table></div></Card>
      <MTRGroups rows={report.rows}/>
    </>}
  </section>;
}