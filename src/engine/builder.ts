import type {Problem,Exam} from './types';
import type {Attempt} from './storage';
import {attemptStatus,mistakeIds} from './progress';
import {pickProblem} from './adaptive';
import {groupCount,groupProblems,partRefs} from './multipart';

export type Selection='random'|'adaptive'|'mistakes';
export type Difficulty='all'|'easy'|'medium'|'hard';
export interface TrainingConfig {
 topics:string[];
 difficulty:Difficulty;
 count:number|'infinite';
 selection:Selection;
 format:'practice'|'exam';
 duration:number;
 requireExplanation:boolean;
}
export interface CustomSession {
 id:string;
 config:TrainingConfig;
 ids:string[];
 weakness:Record<string,number>;
}
export type Candidate=Pick<Problem,'id'|'topic'|'difficulty'|'group'>;
export function defaultConfig(topics:string[]):TrainingConfig{
 return {topics,difficulty:'all',count:10,selection:'random',format:'practice',duration:30,requireExplanation:false};
}
export function eligibleProblems<T extends Candidate>(bank:T[],config:TrainingConfig,attempts:Attempt[]):T[]{
 const selected=new Set(config.topics);
 const mistakes=config.selection==='mistakes'?new Set(mistakeIds(attempts,new Set(bank.map(p=>p.id)))):null;
 return bank.filter(p=>selected.has(p.topic)&&(!mistakes||mistakes.has(p.id))&&
  (config.difficulty==='all'||config.difficulty==='easy'&&p.difficulty<=2||config.difficulty==='medium'&&p.difficulty===3||config.difficulty==='hard'&&p.difficulty>=4));
}
export function historicalWeakness(bank:Candidate[],attempts:Attempt[]):Record<string,number>{
 const byId=new Map(bank.map(p=>[p.id,p.topic]));
 const weakness:Record<string,number>={};
 // Use the last 20 assessed attempts per topic, in submission order.
 const seen:Record<string,number>={};
 const recent:Attempt[]=[];
 for(let i=attempts.length-1;i>=0;i--){
  const a=attempts[i],topic=byId.get(a.problemId);
  if(!topic||attemptStatus(a)==='pending'||(seen[topic]??0)>=20)continue;
  seen[topic]=(seen[topic]??0)+1;recent.push(a);
 }
 for(const a of recent.reverse()){
  const topic=byId.get(a.problemId)!;
  weakness[topic]=Math.max(0,Math.min(4,(weakness[topic]??0)+(attemptStatus(a)==='incorrect'?2:-1)));
 }
 return weakness;
}
export function sampleUnique<T extends Candidate>(bank:T[],count:number,weakness:Record<string,number>,random:()=>number):T[]{
 const pool=[...bank],result:T[]=[];
 while(pool.length&&result.length<count){
  const id=pickProblem(pool,weakness,[],random());
  const i=pool.findIndex(p=>p.id===id);
  if(i<0)break;
  result.push(pool.splice(i,1)[0]);
 }
 return result;
}
export function configError(config:TrainingConfig,available:number):string|undefined{
 if(!available)return 'Нет задач, подходящих под выбранные условия.';
 if(config.count!=='infinite'&&(!Number.isInteger(config.count)||config.count<1||config.count>available))return 'Укажите количество задач от 1 до '+available+'.';
 if(config.count==='infinite'&&(config.format==='exam'||config.selection==='mistakes'))return 'Для этого режима требуется конечное количество задач.';
 if(config.format==='exam'&&(!Number.isInteger(config.duration)||config.duration<1||config.duration>180))return 'Время контрольной: от 1 до 180 минут.';
 return undefined;
}
export function createCustomSession(bank:Candidate[],config:TrainingConfig,attempts:Attempt[],id:string,random:()=>number):CustomSession|null{
 const pool=eligibleProblems(bank,config,attempts);
 if(configError(config,groupCount(pool)))return null;
 const weakness=config.selection==='adaptive'?historicalWeakness(bank,attempts):{};
 // During immediate-feedback practice, selection is dynamic. Exam tasks must be fixed in advance.
 const groups=groupProblems(pool);
 const representatives=groups.map(g=>g.parts[0]);
 const chosen=config.format==='exam'?sampleUnique(representatives,config.count as number,weakness,random)
  .flatMap(p=>groups.find(g=>g.parts[0].id===p.id)!.parts):groups.flatMap(g=>g.parts);
 return {id,config:{...config,topics:[...config.topics]},ids:chosen.map(p=>p.id),weakness};
}
export function customExam(session:CustomSession,problems?:Candidate[]):Exam{
 const refs=problems?groupProblems(problems).flatMap(g=>partRefs(g.parts,1)):session.ids.map(id=>({id,points:1}));
 return {id:session.id,title:'Пробная контрольная',year:0,variant:1,duration:session.config.duration,problems:refs};
}
export function applyExplanation(p:Problem,required:boolean):Problem{
 return required?{...p,answer:{...p.answer,requireExplanation:true}}:p;
}
