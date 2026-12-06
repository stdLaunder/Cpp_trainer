import type {Answer, Response, Result} from './types';
import {selectedLine} from './types';
import {isKnownReason} from './reasons';
export function normalizeOutput(s:string) { return s.replace(/\r\n/g,'\n').replace(/\n$/,''); }
export function acceptedOutputs(answer:Extract<Answer,{verdict:'OK'}>):string[]{
 return [answer.stdout,...(answer.stdoutAlternatives??[])];
}
export function check(answer:Answer,response:Response,options:{allowGuided?:boolean}={}):Result {
 if(answer.verdict!==response.verdict&&!(answer.verdict!=='OK'&&response.verdict!=='OK'&&response.verdict!=='CE'&&answer.acceptedVerdicts?.includes(response.verdict))) return {verdictCorrect:false,detailsCorrect:false};
 if(answer.verdict==='OK'){
   const outputCorrect=acceptedOutputs(answer).some(s=>normalizeOutput(s)===normalizeOutput(response.stdout));
   return {verdictCorrect:true,detailsCorrect:outputCorrect&&answer.requireExplanation?null:outputCorrect,outputCorrect};
 }
 // A line is optional; missing reference metadata or no selection means not graded.
 const line=selectedLine(response);
 const lineCorrect=answer.lines?.length&&line!==undefined?answer.lines.includes(line):null;
 const reasons=[answer.reason,...(answer.reasonAliases??[])];
 const guided=options.allowGuided!==false&&!answer.requireExplanation&&answer.verdict===response.verdict&&response.reasonMode==='guided';
 const reasonCorrect=guided&&response.reasonId&&reasons.some(id=>isKnownReason(id,answer.verdict))?isKnownReason(response.reasonId,answer.verdict)&&reasons.includes(response.reasonId):null;
 const detailsCorrect=lineCorrect===false||reasonCorrect===false?false:reasonCorrect===true?true:null;
 return {verdictCorrect:true,detailsCorrect,lineCorrect,reasonCorrect};
}
