import type {Response,Result} from './types';
export interface Attempt {id?:string;problemId:string;response:Response;result:Result;timestamp:number;review?:boolean;mode?:'exam'|'training'}
const key='cpp-trainer:v1:attempts';
export function loadAttempts():Attempt[]{try{const data=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(data)?data:[];}catch{return [];}}
export function saveAttempt(attempt:Omit<Attempt,'id'>):string {
 const id=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 try{localStorage.setItem(key,JSON.stringify([...loadAttempts(),{...attempt,id}]));}catch{/* storage unavailable */}
 return id;
}
export function hasReviewableExplanation(a:Attempt):boolean {
 return !!(a.response.explanation?.trim()||(a.mode!=='exam'&&a.response.reasonMode==='guided'&&a.response.reasonId));
}
export function applyAttemptReview(attempts:Attempt[],id:string,value:boolean):Attempt[]{
 return attempts.map(a=>a.id===id&&a.result.verdictCorrect&&a.result.detailsCorrect===null&&hasReviewableExplanation(a)?{...a,review:value}:a);
}
export function reviewAttempt(id:string,value:boolean){
 try{localStorage.setItem(key,JSON.stringify(applyAttemptReview(loadAttempts(),id,value)));}catch{/* storage unavailable */}
}
