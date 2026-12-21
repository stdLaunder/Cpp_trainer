import { getCollection } from 'astro:content';
import {topics} from './topics';
import {expandProblem,expandExam} from './multipart';
export {topics} from './topics';
export async function catalog(){
 const sources=(await getCollection('problems')).map(x=>x.data).sort((a,b)=>a.id.localeCompare(b.id));
 const sourceIds=new Set<string>();
 for(const p of sources){if(sourceIds.has(p.id))throw Error('Duplicate source ID: '+p.id);sourceIds.add(p.id);}
 const problems=sources.flatMap(p=>expandProblem(p as Parameters<typeof expandProblem>[0]));
 const ids=new Set<string>();
 for(const p of problems){
  if(ids.has(p.id)||p.group&&sourceIds.has(p.id))throw Error('Duplicate problem: '+p.id);
  ids.add(p.id);
  if(!Object.hasOwn(topics,p.topic))throw Error('Unknown topic: '+p.topic);
 }
 const exams=(await getCollection('exams')).map(x=>expandExam(x.data,problems)).sort((a,b)=>b.year-a.year||a.variant-b.variant);
 const examIds=new Set<string>();
 for(const e of exams){if(examIds.has(e.id))throw Error('Duplicate exam: '+e.id);examIds.add(e.id);}
 return {problems,exams};
}
