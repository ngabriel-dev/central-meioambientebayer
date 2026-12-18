import { test,expect } from 'bun:test';
import { validMTRs,mtrCount,monthlyGroups,filterMovements,effectiveRecords } from '../src/lib/mtr-records';
import {aggregate} from '../src/lib/analytics';
import type {AnalysisRow} from '../src/lib/analytics';
const row=(id:string,mtr:string,weight:number,date='2024-01-02',residue='Entulho'):AnalysisRow=>({id,date,category:residue,destination:'Solvi',weight,volume:0,status:'Recebido',raw:{mtr,residuo:residue},attributes:{}});
test('identical document lines count once without deleting history',()=>{const rows=validMTRs([row('1','240000001274',5290),row('2','240000001274',5290),row('3','240000021931',500,'2024-01-09','Óleo')]);expect(rows.reduce((s,r)=>s+r.weight,0)).toBe(5790);expect(mtrCount(rows)).toBe(2);});
test('different residue lines under one MTR retain weights but count one document',()=>{const rows=validMTRs([row('1','240000001274',5290),row('2','240000001274',500,'2024-01-02','Óleo')]);expect(monthlyGroups(rows)[0]?.weight).toBe(5790);expect(aggregate(rows,'mes','quantidade')).toEqual([{name:'2024-01',value:1}]);});
test('internal FERs and cancelled or undated documents do not contribute to MTR totals',()=>expect(validMTRs([{...row('1','',63.5),raw:{fer:'8221'}},{...row('2','240000001274',5290),status:'Cancelado'},row('3','240000001274',5290,'')])).toEqual([]));
test('monthly search and month-year-destination filters return actual group rows',()=>{const rows=[row('1','240000001274',5290),row('2','240000021931',500,'2024-02-09','Óleo')];expect(filterMovements(rows,'01','2024','2024-01','Solvi').map(r=>r.id)).toEqual(['1']);expect(filterMovements(rows,'01','2025','')).toEqual([]);});
test('groups sort by date and preserve January 2',()=>expect(monthlyGroups([row('2','240000021931',500,'2024-01-09'),row('1','240000001274',5290)])[0]?.rows.map(r=>r.date)).toEqual(['2024-01-02','2024-01-09']));

test('same official movement from two sources is counted once despite kg quantity field',()=>{const a={...row('1','240000001274',5290),raw:{mtr:'240000001274',residuo:'Entulho',quantidade:5290,unidade:'kg'}};const b=row('other','240000001274',5290);expect(validMTRs([a,b]).length).toBe(1);});

test('consolidated destination records exclude cancelled and pending MTRs but preserve internal FERs',()=>{
 const internal={...row('internal','',50),status:'Salvo (não emitido)',raw:{fer:'8221',residuo:'Químico'}};
 const cancelled={...row('cancelled','250001',20),status:'Cancelado'};
 const pending={...row('pending','250002',30),status:'Salvo (não emitido)'};
 const received=row('received','250003',40);
 expect(effectiveRecords([internal,cancelled,pending,received]).map(r=>r.id)).toEqual(['internal','received']);
});
