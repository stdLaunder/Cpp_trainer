import { getCollection } from 'astro:content';
export const topics = { basics:'Основы', pointers:'Указатели и ссылки', lifetime:'Время жизни', constructors:'Конструкторы и деструкторы', 'rule-of-three':'Правило трёх', operators:'Перегрузка операторов', inheritance:'Наследование', polymorphism:'Полиморфизм', 'virtual-inheritance':'Виртуальное наследование', templates:'Шаблоны', mixed:'Комбинированные задачи' };
export async function catalog(){
 const problems=(await getCollection('problems')).map(x=>x.data).sort((a,b)=>a.id.localeCompare(b.id));
 const exams=(await getCollection('exams')).map(x=>x.data).sort((a,b)=>b.year-a.year||a.variant-b.variant);
 const ids=new Set<string>();
 for(const p of problems){if(ids.has(p.id))throw Error('Duplicate problem: '+p.id);ids.add(p.id);if(!Object.hasOwn(topics,p.topic))throw Error('Unknown topic: '+p.topic);}
 const examIds=new Set<string>();
 for(const e of exams){if(examIds.has(e.id))throw Error('Duplicate exam: '+e.id);examIds.add(e.id);const seen=new Set<string>();for(const p of e.problems){if(!ids.has(p.id)||seen.has(p.id))throw Error('Invalid exam reference: '+p.id);seen.add(p.id);}}
 return {problems,exams};
}
