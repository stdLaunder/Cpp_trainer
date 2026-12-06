import type {Answer, Response, Result} from './types';
export function normalizeOutput(s:string) { return s.replace(/\r\n/g,'\n').replace(/\n$/,''); }
export function check(answer:Answer,response:Response):Result {
 if(answer.verdict!==response.verdict) return {verdictCorrect:false,detailsCorrect:false};
 return {verdictCorrect:true,detailsCorrect:answer.verdict==='OK'?normalizeOutput(answer.stdout)===normalizeOutput(response.stdout):answer.verdict==='UB'?null:true};
}
