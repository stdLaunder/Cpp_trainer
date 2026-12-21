export type Verdict = 'OK' | 'UB' | 'CE' | 'RE';
export type ErrorVerdict = Exclude<Verdict,'OK'>;
export type Answer =
  | {verdict:'OK'; stdout:string; stdoutAlternatives?:string[]; requireExplanation?:boolean}
  | {verdict:ErrorVerdict; reason:string; lines?:number[]; reasonAliases?:string[]; requireExplanation?:boolean; acceptedVerdicts?:('UB'|'RE')[]};
export interface Problem { id:string; title:string; topic:string; tags:string[]; difficulty:number; standard:string; code:string; prompt?:string; trainingPrompt?:string; answer:Answer; hints:string[]; explanation:string }
export interface Response { verdict:Verdict; stdout:string; explanation:string; ubLine?:number; errorLine?:number; reasonMode?:'free'|'guided'; reasonId?:string }
export interface Result {
  verdictCorrect:boolean;
  detailsCorrect:boolean|null;
  outputCorrect?:boolean;
  lineCorrect?:boolean|null;
  reasonCorrect?:boolean|null;
  explanationOmitted?:boolean; // optional training answer, not an assessed explanation
}
export interface Exam {id:string;title:string;year:number;variant:number;duration:number;problems:{id:string;points:number}[]}

export function selectedLine(response:Response|undefined):number|undefined {
  return response?.verdict==='UB'?response.ubLine:response?.verdict==='OK'?undefined:response?.errorLine;
}
