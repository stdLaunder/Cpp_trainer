export type Verdict = 'OK' | 'UB' | 'CE' | 'RE';
export type Answer = {verdict:'OK';stdout:string} | {verdict:'UB'|'CE'|'RE';reason:string};
export interface Problem { id:string; title:string; topic:string; tags:string[]; difficulty:number; standard:string; code:string; answer:Answer; hints:string[]; explanation:string }
export interface Response { verdict:Verdict; stdout:string; explanation:string; ubLine?:number }
export interface Result { verdictCorrect:boolean; detailsCorrect:boolean|null }
export interface Exam {id:string;title:string;year:number;variant:number;duration:number;problems:{id:string;points:number}[]}
