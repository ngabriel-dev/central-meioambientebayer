import type { AnalysisRow } from './analytics';
export const MTR_TOPICS = ['Bituca de Cigarro','Efluente (Caixa de Gordura Club/Restaurante)','Efluente (Tanque linha marrom)','Eletrônicos','Lixo Comum (Rejeito)','Papel e Papelão','Plástico','Podas e jardinagem','Produtos químicos inservíveis (L)','Produtos químicos inservíveis (S)','Resíduo de Construção Civil (Entulho)','Sucata de Madeira','Sucata de Metal','Vidro'] as const;
const normalize=(value:unknown)=>String(value??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
const topics=new Map(MTR_TOPICS.map(topic=>[normalize(topic),topic]));
export function visibleMTRTopics(rows:AnalysisRow[]){return rows.flatMap(row=>{const topic=topics.get(normalize(row.raw['residuo']??row.category));return topic?[{...row,category:topic}]:[];});}
