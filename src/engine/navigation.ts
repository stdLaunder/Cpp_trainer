import {check} from './checker';
import {isKnownReason} from './reasons';
import type {Problem, Response} from './types';
export type TaskStatus = 'untouched'|'draft'|'skipped'|'correct'|'incorrect'|'review'|'saved';
export function taskStatus(problem:Problem,response:Response|undefined,submitted:boolean,skipped:boolean,exam:boolean,finished:boolean,review?:boolean,allowOmittedExplanation=false):TaskStatus{
  if(exam&&!finished) return response?'saved':skipped?'skipped':'untouched';
  if(response&&(submitted||finished)){
    const r=check(problem.answer,response,{allowGuided:!exam,allowOmittedExplanation:!exam&&allowOmittedExplanation});
    if(!r.verdictCorrect||r.detailsCorrect===false)return 'incorrect';
    if(r.detailsCorrect!==null)return 'correct';
    const hasExplanation=!!(response.explanation.trim()||(!exam&&response.reasonMode==='guided'&&response.reasonId));
    if(!hasExplanation)return 'incorrect';
    return review===undefined?'review':review?'correct':'incorrect';
  }
  if(skipped)return 'skipped';
  return response?'draft':'untouched';
}
export function nextIndex(index:number,length:number){return Math.min(index+1,Math.max(0,length-1));}
export function canSubmit(response:Response|undefined,requireExplanation=false,allowOmittedExplanation=false){
  if(!response)return false;
  if(requireExplanation)return allowOmittedExplanation||!!response.explanation.trim();
  if(response.verdict==='OK')return true;
  if(response.reasonMode==='guided')return response.reasonId?isKnownReason(response.reasonId,response.verdict):allowOmittedExplanation;
  return allowOmittedExplanation||!!response.explanation.trim();
}
