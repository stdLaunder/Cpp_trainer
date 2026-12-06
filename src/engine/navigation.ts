import {check} from './checker';
import {isKnownReason} from './reasons';
import type {Problem, Response} from './types';
export type TaskStatus = 'untouched'|'draft'|'skipped'|'correct'|'incorrect'|'review'|'saved';
export function taskStatus(problem:Problem,response:Response|undefined,submitted:boolean,skipped:boolean,exam:boolean,finished:boolean,review?:boolean):TaskStatus{
  if(exam&&!finished) return response?'saved':skipped?'skipped':'untouched';
  if(response&&(submitted||finished)){
    const r=check(problem.answer,response,{allowGuided:!exam});
    if(!r.verdictCorrect||r.detailsCorrect===false)return 'incorrect';
    return r.detailsCorrect===null?(review===undefined?'review':review?'correct':'incorrect'):'correct';
  }
  if(skipped)return 'skipped';
  return response?'draft':'untouched';
}
export function nextIndex(index:number,length:number){return Math.min(index+1,Math.max(0,length-1));}
export function canSubmit(response:Response|undefined,requireExplanation=false){
  return !!response&&(requireExplanation?!!response.explanation.trim():(response.verdict==='OK'||(response.reasonMode==='guided'?!!response.reasonId&&isKnownReason(response.reasonId,response.verdict):!!response.explanation.trim())));
}
