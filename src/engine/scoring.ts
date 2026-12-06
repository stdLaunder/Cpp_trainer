import {check} from './checker';
import type {Exam,Problem,Response,Verdict} from './types';

export type ScorePart = {label:string; max:number; earned:number; pending:number};
export interface TaskScore {id:string; max:number; earned:number; pending:number; parts:ScorePart[]; status:'unanswered'|'incorrect'|'partial'|'review'|'correct'; actual?:Verdict; expected:Verdict}

function part(label:string,max:number,state:boolean|'pending'):ScorePart {
  return {label,max,earned:state===true?max:0,pending:state==='pending'?max:0};
}

// Training rubric, not official examiner marking. All weights add up to the original task maximum.
// Optional line never adds points, but a wrong selected line prevents full error-detail credit.
export function scoreTask(problem:Problem,max:number,response?:Response,review?:boolean):TaskScore {
  const answer=problem.answer;
  const r=response?check(answer,response,{allowGuided:false}):null;
  const correct=r?.verdictCorrect===true;
  const hasExplanation=!!response?.explanation.trim();
  const manual=(eligible:boolean):boolean|'pending'=>!eligible||!hasExplanation?false:review===undefined?'pending':review;
  const parts=[part('Вердикт',max/2,correct)];
  if(answer.verdict==='OK'){
    const output=correct&&r?.outputCorrect===true;
    parts.push(part('Вывод',answer.requireExplanation?max/4:max/2,output));
    if(answer.requireExplanation)parts.push(part('Обоснование',max/4,manual(output)));
  }else{
    parts.push(part('Обоснование',max/2,manual(correct&&r?.lineCorrect!==false)));
  }
  const earned=parts.reduce((sum,p)=>sum+p.earned,0);
  const pending=parts.reduce((sum,p)=>sum+p.pending,0);
  const status=!response?'unanswered':pending>0?'review':earned===max?'correct':earned>0?'partial':'incorrect';
  return {id:problem.id,max,earned,pending,parts,status,actual:response?.verdict,expected:answer.verdict};
}
export function scoreExam(exam:Exam,problems:Problem[],responses:Record<string,Response>,reviews:Record<string,boolean>){
  const byId=new Map(problems.map(p=>[p.id,p]));
  const rows=exam.problems.map(ref=>{
    const p=byId.get(ref.id);
    if(!p)throw Error('Missing problem '+ref.id);
    return scoreTask(p,ref.points,responses[ref.id],reviews[ref.id]);
  });
  return {rows,earned:rows.reduce((s,r)=>s+r.earned,0),pending:rows.reduce((s,r)=>s+r.pending,0),max:rows.reduce((s,r)=>s+r.max,0),unanswered:rows.filter(r=>r.status==='unanswered').length};
}
