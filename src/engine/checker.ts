import type {Answer, Response, Result} from './types';
import {selectedLine} from './types';
import {isKnownReason} from './reasons';
export function normalizeOutput(s:string) { return s.replace(/\r\n/g,'\n').replace(/\n$/,''); }
export function acceptedOutputs(answer:Extract<Answer,{verdict:'OK'}>):string[]{
 return [answer.stdout,...(answer.stdoutAlternatives??[])];
}
export function check(answer:Answer,response:Response,options:{allowGuided?:boolean;allowOmittedExplanation?:boolean}={}):Result {
 if(answer.verdict!==response.verdict&&!(answer.verdict!=='OK'&&response.verdict!=='OK'&&response.verdict!=='CE'&&answer.acceptedVerdicts?.includes(response.verdict))) return {verdictCorrect:false,detailsCorrect:false};
 const allowOmitted=options.allowOmittedExplanation===true&&options.allowGuided!==false;
 if(answer.verdict==='OK'){
   const outputCorrect=acceptedOutputs(answer).some(s=>normalizeOutput(s)===normalizeOutput(response.stdout));
   const omitted=allowOmitted&&!!answer.requireExplanation&&!response.explanation.trim();
   return {verdictCorrect:true,detailsCorrect:outputCorrect&&answer.requireExplanation&&!omitted?null:outputCorrect,outputCorrect,...(omitted?{explanationOmitted:true}:{})};
 }
 // A line is optional; missing reference metadata or no selection means not graded.
 const line=selectedLine(response);
 const lineCorrect=answer.lines?.length&&line!==undefined?answer.lines.includes(line):null;
 const reasons=[answer.reason,...(answer.reasonAliases??[])];
 const usingGuided=options.allowGuided!==false&&!answer.requireExplanation&&response.reasonMode==='guided';
 const guided=usingGuided&&answer.verdict===response.verdict;
 const reasonCorrect=guided&&response.reasonId&&reasons.some(id=>isKnownReason(id,answer.verdict))?isKnownReason(response.reasonId,answer.verdict)&&reasons.includes(response.reasonId):null;
 const omitted=allowOmitted&&!(usingGuided?response.reasonId:response.explanation.trim());
 const detailsCorrect=lineCorrect===false||reasonCorrect===false?false:reasonCorrect===true||omitted?true:null;
 return {verdictCorrect:true,detailsCorrect,lineCorrect,reasonCorrect,...(omitted?{explanationOmitted:true}:{})};
}
