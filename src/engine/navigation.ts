import {check} from './checker';
import type {Problem, Response} from './types';
export type TaskStatus = 'untouched'|'draft'|'skipped'|'correct'|'incorrect'|'review'|'saved';
export function taskStatus(problem:Problem,response:Response|undefined,submitted:boolean,skipped:boolean,exam:boolean,finished:boolean):TaskStatus{
  if(exam&&!finished) return response?'saved':skipped?'skipped':'untouched';
  if(response&&(submitted||finished)){
    const r=check(problem.answer,response);
    if(!r.verdictCorrect||r.detailsCorrect===false)return 'incorrect';
    return r.detailsCorrect===null?'review':'correct';
  }
  if(skipped)return 'skipped';
  return response?'draft':'untouched';
}
export function nextIndex(index:number,length:number){return Math.min(index+1,Math.max(0,length-1));}
export function canSubmit(response:Response|undefined){
  return !!response&&(response.verdict!=='UB'||!!response.explanation.trim());
}
