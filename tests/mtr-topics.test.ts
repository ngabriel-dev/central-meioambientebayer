import {test,expect} from 'bun:test';
import {MTR_TOPICS,visibleMTRTopics} from '../src/lib/mtr-topics';
import type {AnalysisRow} from '../src/lib/analytics';
const row=(residuo:string):AnalysisRow=>({id:residuo,date:'2024-01-02',category:'Efluente',destination:'Destino',status:'Recebido',weight:7.5,volume:0,raw:{residuo},attributes:{}});
test('reference topics appear once despite repeated images',()=>{expect(MTR_TOPICS.length).toBe(14);expect(new Set(MTR_TOPICS).size).toBe(14);});
test('selected residues only, not other members of the same broad category',()=>{const input=[row('Efluente (Tanque linha marrom)'),row('Efluente (Limpeza da fossa)'),row('Óleo Vegetal')];expect(visibleMTRTopics(input).map(r=>r.category)).toEqual(['Efluente (Tanque linha marrom)']);expect(input.length).toBe(3);});
test('accents and case do not duplicate topics or change stored weights',()=>{expect(visibleMTRTopics([row(' ELETRONICOS ')])[0]?.category).toBe('Eletrônicos');expect(visibleMTRTopics([row(' ELETRONICOS ')])[0]?.weight).toBe(7.5);});
