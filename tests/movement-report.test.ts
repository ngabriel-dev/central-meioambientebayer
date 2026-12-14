import {test,expect} from 'bun:test';
import {movementReport,reportDetailRows} from '../src/lib/movement-report';
import type {AnalysisRow} from '../src/lib/analytics';
const row=(changes:Partial<AnalysisRow>={}):AnalysisRow=>({id:'1',date:'2026-07-14',category:'Químico',destination:'Destino',status:'Recebido',weight:7.5,volume:2,attributes:{},raw:{mtr:'123',residuo:'Ácidos diluídos'},...changes});
const filters={from:'',to:'',residue:'todos',destination:'todos',group:'mes'};
test('outgoing report only includes completed official movements, distinct documents and lines',()=>{
 const a=row();const b=row({id:'2',weight:10,raw:{mtr:'123',residuo:'Solventes'}});
 const result=movementReport([a,a,b,row({status:'Cancelado'}),row({raw:{fer:'11'}})],'saidas',filters);
 expect(result.weight).toBe(17.5);expect(result.mtrs).toBe(1);expect(result.rows.length).toBe(2);expect(result.volume).toBe(4);
});
test('incineration preserves internal FERs and missing dates without inventing MTRs',()=>{
 const result=movementReport([row({date:'',status:'Salvo (não emitido)',raw:{fer:'11'}})],'incineracao',filters);
 expect(result.weight).toBe(7.5);expect(result.undated).toBe(1);expect(result.fers).toBe(1);expect(result.mtrs).toBe(0);
 expect(reportDetailRows(result.rows)[0]?.Data).toBe('');expect(reportDetailRows(result.rows)[0]?.MTR).toBe('');
});
test('date interval excludes undated lines but retains July 14 exactly',()=>{
 const result=movementReport([row(),row({date:''}),row({date:'2026-07-13'})],'coprocessamento',{...filters,from:'2026-07-14',to:'2026-07-14'});
 expect(result.rows.length).toBe(1);expect(reportDetailRows(result.rows)[0]?.Data).toBe('2026-07-14');
});
test('residue and destination filters select only the chosen chemicals',()=>{
 const result=movementReport([row(),row({destination:'Outro'}),row({raw:{residuo:'Solventes'}})],'incineracao',{...filters,residue:'Ácidos diluídos',destination:'Destino'});
 expect(result.weight).toBe(7.5);expect(result.residues).toEqual([{name:'Ácidos diluídos',value:7.5}]);
});
test('weekly and daily reports aggregate weights without changing dates',()=>{
 expect(movementReport([row()],'incineracao',{...filters,group:'semana'}).periods).toEqual([{name:'2026-07-13',value:7.5}]);
 expect(movementReport([row()],'incineracao',{...filters,group:'dia'}).periods).toEqual([{name:'2026-07-14',value:7.5}]);
});
