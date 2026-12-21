import type {Problem,Verdict} from './types';
import {hasReviewableExplanation,type Attempt} from './storage';
export type AttemptStatus='correct'|'incorrect'|'pending';
export type ErrorKind='verdict'|'output'|'line'|'reason'|'explanation'|'other';
export const errorLabels:Record<ErrorKind,string>={verdict:'Классификация',output:'Вывод программы',line:'Строка ошибки',reason:'Причина из справочника',explanation:'Развёрнутое обоснование',other:'Детали (старые попытки)'};
export const verdicts:Verdict[]=['UB','CE','RE','OK'];
export type ProblemMeta=Pick<Problem,'id'|'title'|'topic'> & {verdict:Verdict;reason?:string};
export function problemMeta(p:Problem):ProblemMeta{
 return {id:p.id,title:p.title+(p.group?' · подпункт '+p.group.number:''),topic:p.topic,verdict:p.answer.verdict,reason:p.answer.verdict==='OK'?undefined:p.answer.reason};
}
export function attemptStatus(a:Attempt):AttemptStatus{
 if(!a.result.verdictCorrect||a.result.detailsCorrect===false)return 'incorrect';
 if(a.result.detailsCorrect===true)return 'correct';
 if(!hasReviewableExplanation(a)||a.review===false)return 'incorrect';
 return a.review===true?'correct':'pending';
}
export function errorKinds(a:Attempt):ErrorKind[]{
 const r=a.result;
 if(!r.verdictCorrect)return ['verdict'];
 const kinds:ErrorKind[]=[];
 if(r.outputCorrect===false)kinds.push('output');
 if(r.lineCorrect===false)kinds.push('line');
 if(r.reasonCorrect===false)kinds.push('reason');
 if(r.detailsCorrect===null&&(!hasReviewableExplanation(a)||a.review===false))kinds.push('explanation');
 if(r.detailsCorrect===false&&!kinds.length)kinds.push('other');
 return kinds;
}
export interface Totals{attempts:number;correct:number;incorrect:number;pending:number;verdictCorrect:number}
function empty():Totals{return {attempts:0,correct:0,incorrect:0,pending:0,verdictCorrect:0};}
function add(t:Totals,a:Attempt){t.attempts++;t[attemptStatus(a)]++;if(a.result.verdictCorrect)t.verdictCorrect++;}
export function accuracy(t:Totals):number|null{
 const assessed=t.correct+t.incorrect;
 return assessed?Math.round(100*t.correct/assessed):null;
}
export function latestAttempts(attempts:Attempt[],knownIds:Set<string>):Map<string,Attempt>{
 const latest=new Map<string,Attempt>();
 // History is appended in submission order. A review edits a record in place.
 for(const a of attempts)if(knownIds.has(a.problemId))latest.set(a.problemId,a);
 return latest;
}
export function mistakeIds(attempts:Attempt[],knownIds:Set<string>):string[]{
 // An outstanding mistake stays open until a fully correct attempt, even if a later
 // attempt is still awaiting review. Unknown/pending-only problems are not mistakes.
 const open=new Set<string>();
 for(const a of attempts){
  if(!knownIds.has(a.problemId))continue;
  const status=attemptStatus(a);
  if(status==='incorrect'){open.delete(a.problemId);open.add(a.problemId);}
  if(status==='correct')open.delete(a.problemId);
 }
 return [...open].reverse();
}
export function progress(attempts:Attempt[],problems:ProblemMeta[]){
 const byId=new Map(problems.map(p=>[p.id,p]));
 const known=new Set(byId.keys());
 const valid=attempts.filter(a=>known.has(a.problemId));
 const latest=latestAttempts(valid,known);
 const overall=empty();
 const topics=new Map<string,Totals>();
 const mechanisms=new Map<string,Totals&{verdict:Verdict;reason:string}>();
 const errors:Record<ErrorKind,number>={verdict:0,output:0,line:0,reason:0,explanation:0,other:0};
 const confusion=Object.fromEntries(verdicts.map(v=>[v,Object.fromEntries(verdicts.map(w=>[w,0]))])) as Record<Verdict,Record<Verdict,number>>;
 let streak=0,bestStreak=0;
 for(const a of valid){
  const p=byId.get(a.problemId)!;
  add(overall,a);
  const t=topics.get(p.topic)??empty();add(t,a);topics.set(p.topic,t);
  if(p.reason){
   const key=p.verdict+':'+p.reason;
   const m=mechanisms.get(key)??{...empty(),verdict:p.verdict,reason:p.reason};add(m,a);mechanisms.set(key,m);
  }
  for(const kind of errorKinds(a))errors[kind]++;
  if(verdicts.includes(a.response.verdict))confusion[p.verdict][a.response.verdict]++;
  streak=attemptStatus(a)==='correct'?streak+1:0;bestStreak=Math.max(streak,bestStreak);
 }
 const perTopic=Object.fromEntries([...new Set(problems.map(p=>p.topic))].map(topic=>{
  const bank=problems.filter(p=>p.topic===topic);
  const mastered=bank.filter(p=>{const a=latest.get(p.id);return a&&attemptStatus(a)==='correct';}).length;
  return [topic,{...topics.get(topic)??empty(),bank:bank.length,mastered}];
 }));
 return {overall,perTopic,mechanisms:[...mechanisms.values()].sort((a,b)=>b.incorrect-a.incorrect||b.attempts-a.attempts),errors,confusion,streak,bestStreak,unique:latest.size,mastered:[...latest.values()].filter(a=>attemptStatus(a)==='correct').length,mistakes:mistakeIds(valid,known),unknown:attempts.length-valid.length};
}
