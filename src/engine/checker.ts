import type {Answer, Response, Result} from './types';
import {isKnownReason} from './reasons';
export function normalizeOutput(s:string) { return s.replace(/\r\n/g,'\n').replace(/\n$/,''); }
export function acceptedOutputs(answer:Extract<Answer,{verdict:'OK'}>):string[]{
 return [answer.stdout,...(answer.stdoutAlternatives??[])];
}
export function check(answer:Answer,response:Response,options:{allowGuided?:boolean}={}):Result {
 if(answer.verdict!==response.verdict) return {verdictCorrect:false,detailsCorrect:false};
 if(answer.verdict==='OK'){
   const outputCorrect=acceptedOutputs(answer).some(s=>normalizeOutput(s)===normalizeOutput(response.stdout));
   return {verdictCorrect:true,detailsCorrect:outputCorrect,outputCorrect};
 }
 if(answer.verdict!=='UB')return {verdictCorrect:true,detailsCorrect:true};
 // A line is optional; missing reference metadata or no selection means not graded.
 const lineCorrect=answer.lines?.length&&response.ubLine!==undefined?answer.lines.includes(response.ubLine):null;
 const reasons=[answer.reason,...(answer.reasonAliases??[])];
 const guided=options.allowGuided!==false&&response.reasonMode==='guided';
 const reasonCorrect=guided&&response.reasonId&&reasons.some(isKnownReason)?reasons.includes(response.reasonId):null;
 const detailsCorrect=lineCorrect===false||reasonCorrect===false?false:reasonCorrect===true?true:null;
 return {verdictCorrect:true,detailsCorrect,lineCorrect,reasonCorrect};
}
