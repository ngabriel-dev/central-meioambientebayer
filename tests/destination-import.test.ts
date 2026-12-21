import { test,expect } from 'bun:test';import * as XLSX from 'xlsx';
import {readSheets,autoMapping,previewImport,spreadsheetDate,spreadsheetNumber} from '../src/lib/destination-import';
const workbook=()=>{const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['PALLET 1'],['DATA',null,'FER',null,'PESO',null,'ACONDICIONAMENTO',null,null,'TIPO DE RESÍDUO',null,'ESTADO FISICO',null,'QUANTIDADE',null,'CENTRO DE CUSTO'],['2026-05-14',null,8221,null,63.5,null,'BOMBONAS',null,null,null,'DESCARTE DE AMOSTRAS',null,'SÓLIDO',null,6,'MWXX900168'],['TOTAL SÓLIDO',null,null,null,63.5],['2026-05-14',null,8221,null,63.5,null,'BOMBONAS',null,null,null,'DESCARTE DE AMOSTRAS',null,'SÓLIDO',null,6,'MWXX900168'],[null,null,10310,null,94.5,null,'BOMBONAS',null,null,null,'FARMACÊUTICOS',null,'SÓLIDO',null,3,'MWXX900168']]),'Incineração');w.Sheets['Incineração']!['!merges']=[{s:{r:1,c:9},e:{r:1,c:10}},{s:{r:1,c:11},e:{r:1,c:12}},{s:{r:1,c:13},e:{r:1,c:14}}];return XLSX.write(w,{type:'array',bookType:'xlsx'});};
test('merged residue columns are recognized without counting subtotals or repeated lines',()=>{const s=readSheets(workbook())[0]!;const p=previewImport(s,autoMapping(s),'arquivo.xlsx');expect(p.accepted.length).toBe(2);expect(p.ignored).toBe(1);expect(p.accepted[0]?.row.residuo).toBe('DESCARTE DE AMOSTRAS');expect(p.accepted.reduce((s,a)=>s+a.row.peso_kg,0)).toBe(158);});
test('FERs stay internal, missing dates are preserved and MTRs are not invented',()=>{const s=readSheets(workbook())[0]!;const p=previewImport(s,autoMapping(s),'arquivo.xlsx');expect(p.accepted[1]?.row.data).toBeNull();expect(p.accepted[0]?.row.fer).toBe('8221');expect(p.accepted[0]?.row.mtr).toBeNull();expect(p.accepted[0]?.row.situacao).toBe('Salvo (não emitido)');});
test('existing duplicate lines are ignored on append',()=>{const s=readSheets(workbook())[0]!;const first=previewImport(s,autoMapping(s),'arquivo.xlsx');const second=previewImport(s,autoMapping(s),'arquivo.xlsx',first.accepted.map(a=>a.row));expect(second.accepted).toEqual([]);expect(second.ignored).toBe(3);});
test('invalid weights and impossible dates are rejected',()=>{const s=readSheets(workbook())[0]!;s.rows[0]!.cells[4]=-1;s.rows[1]!.cells[0]='31/02/2026';const p=previewImport(s,autoMapping(s),'arquivo.xlsx');expect(p.errors.length).toBe(2);});
test('kilogram decimal formats and date-only values stay correct',()=>{expect(spreadsheetNumber('7,5')).toBe(7.5);expect(spreadsheetNumber(680)).toBe(680);expect(spreadsheetDate('14/07/2026')).toBe('2026-07-14');expect(spreadsheetDate('31/02/2026')).toBeNull();});

test('merged columns preserve six units and physical state without treating numeric noise as residue',()=>{const s=readSheets(workbook())[0]!;const p=previewImport(s,autoMapping(s),'arquivo.xlsx');expect(p.accepted[0]?.row.unidades).toBe(6);expect(p.accepted[0]?.row.detalhes['estado_fisico']).toBe('SÓLIDO');});

test('CSV synchronization updates the exported ID without creating another record',()=>{
 const id='12345678-1234-4234-8234-123456789abc';
 const csv=`ID do registro,Data,FER,Tipo de resíduo,Peso (kg),Palete,Situação\n${id},2026-07-14,8221,Produto químico,8.5,2,Salvo (não emitido)`;
 const sheet=readSheets(new TextEncoder().encode(csv).buffer)[0]!;
 const mapping=autoMapping(sheet);
 const first=previewImport(sheet,mapping,'atualizacao.csv');
 expect(first.errors[0]?.error).toContain('ID não encontrado');
 const base=readSheets(workbook())[0]!;
 const original=previewImport(base,autoMapping(base),'original.xlsx').accepted[0]!.row;
 const existing={...original,id,data:'2026-07-14',residuo:'Produto químico',peso_kg:7.5,detalhes:{pallet:'2'}};
 const preview=previewImport(sheet,mapping,'atualizacao.csv',[existing]);
 expect(preview.accepted.length).toBe(1);
 expect(preview.accepted[0]?.row.id).toBe(id);
 expect(preview.accepted[0]?.row.peso_kg).toBe(8.5);
 expect(preview.accepted[0]?.warnings).toContain('Atualiza o registro existente pelo ID');
 const unchanged=previewImport(sheet,mapping,'atualizacao.csv',preview.accepted.map(a=>a.row));
 expect(unchanged.accepted.length).toBe(0);
 expect(unchanged.ignored).toBe(1);
});
