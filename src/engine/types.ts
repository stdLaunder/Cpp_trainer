export type Verdict = 'OK' | 'UB' | 'CE' | 'RE';
export type Answer =
  | {verdict:'OK'; stdout:string; stdoutAlternatives?:string[]}
  | {verdict:'UB'; reason:string; lines?:number[]; reasonAliases?:string[]}
  | {verdict:'CE'|'RE'; reason:string};
export interface Problem { id:string; title:string; topic:string; tags:string[]; difficulty:number; standard:string; code:string; answer:Answer; hints:string[]; explanation:string }
export interface Response { verdict:Verdict; stdout:string; explanation:string; ubLine?:number; reasonMode?:'free'|'guided'; reasonId?:string }
export interface Result {
  verdictCorrect:boolean;
  detailsCorrect:boolean|null;
  outputCorrect?:boolean;
  lineCorrect?:boolean|null;
  reasonCorrect?:boolean|null;
}
export interface Exam {id:string;title:string;year:number;variant:number;duration:number;problems:{id:string;points:number}[]}
