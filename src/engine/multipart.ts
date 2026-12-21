import type {Answer,CodeEdit,Exam,MultipartProblem,Problem,ProblemGroup} from './types';
import type {TaskStatus} from './navigation';

type Groupable={id:string;group?:ProblemGroup};
export type ProblemSource=Problem|MultipartProblem;
export interface Group<T>{id:string;parts:T[]}

export function codeLines(code:string):string[]{
 return code.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
}

// Every edit is applied to the selected base version (within a part, edits run in order).
// A search must match exactly once; a typo or ambiguous search must fail the build.
export function applyEdits(original:string,edits:CodeEdit[]):string{
 let code=original;
 for(const {find,replace} of edits){
  const at=code.indexOf(find);
  if(!find||at<0||code.indexOf(find,at+1)>=0)throw Error('Edit must match exactly once: '+JSON.stringify(find));
  code=code.slice(0,at)+replace+code.slice(at+find.length);
 }
 return code;
}

// Mark modified/inserted lines, not merely lines shifted by an insertion/deletion.
export function changedLines(original:string,modified:string):number[]{
 const a=codeLines(original),b=codeLines(modified);
 const lcs=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
  lcs[i][j]=a[i]===b[j]?1+lcs[i+1][j+1]:Math.max(lcs[i+1][j],lcs[i][j+1]);
 let i=0,j=0;const changed:number[]=[];
 while(j<b.length){
  if(i<a.length&&a[i]===b[j]){i++;j++;}
  else if(i<a.length&&lcs[i+1][j]>=lcs[i][j+1])i++;
  else changed.push(++j);
 }
 return changed;
}

export function validateAnswer(code:string,answer:Answer){
 if(answer.verdict==='OK')return;
 if(answer.acceptedVerdicts&&(answer.verdict==='CE'||answer.acceptedVerdicts.includes(answer.verdict)))
  throw Error('Only an alternate UB/RE classification is allowed');
 if(answer.lines){
  const count=codeLines(code).length;
  if(answer.lines.some(n=>n<1||n>count)||new Set(answer.lines).size!==answer.lines.length)
   throw Error('Error line numbers must be unique and inside the displayed code');
 }
}
function joinPrompt(a?:string,b?:string){return [a,b].filter(Boolean).join('\n\n')||undefined;}

export function expandProblem(source:ProblemSource):Problem[]{
 if(!('parts' in source)){validateAnswer(source.code,source.answer);return [source];}
 const {parts,...base}=source;
 if(parts.length<2)throw Error('Multipart problem requires at least two parts: '+base.id);
 const ids=new Set<string>();
 const versions=new Map<string,{code:string;number:number}>();
 return parts.map((part,i)=>{
  if(ids.has(part.id))throw Error('Duplicate part ID: '+base.id+'/'+part.id);
  ids.add(part.id);
  if(part.code!==undefined&&part.edits!==undefined)throw Error('Use either code or edits: '+base.id+'/'+part.id);
  if(i===0&&(part.code!==undefined||part.edits!==undefined||part.change!==undefined||part.from!==undefined))throw Error('First part must use the original code: '+base.id);
  const previous=part.from===undefined?undefined:versions.get(part.from);
  if(part.from!==undefined&&!previous)throw Error('Base part must be an earlier part: '+base.id+'/'+part.id);
  const reference=previous?.code??base.code;
  const code=part.code??applyEdits(reference,part.edits??[]);
  if(!code.trim())throw Error('Empty code: '+base.id+'/'+part.id);
  if(code!==reference&&!part.change?.trim())throw Error('Describe the modification: '+base.id+'/'+part.id);
  if(part.change&&code===reference)throw Error('Modification does not change code: '+base.id+'/'+part.id);
  validateAnswer(code,part.answer);
  const weight=part.weight??1;
  if(!Number.isFinite(weight)||weight<=0)throw Error('Part weight must be positive: '+base.id+'/'+part.id);
  versions.set(part.id,{code,number:i+1});
  return {...base,id:base.id+'--'+part.id,code,answer:part.answer,hints:part.hints,explanation:part.explanation,
   prompt:joinPrompt(base.prompt,part.prompt),trainingPrompt:joinPrompt(base.trainingPrompt,part.trainingPrompt),
   group:{id:base.id,number:i+1,total:parts.length,weight,change:part.change,from:previous?.number,changedLines:changedLines(reference,code)}};
 });
}

export function groupProblems<T extends Groupable>(problems:readonly T[]):Group<T>[]{
 const groups=new Map<string,Group<T>>();
 for(const p of problems){
  const id=p.group?.id??p.id;
  const g=groups.get(id)??{id,parts:[]};
  g.parts.push(p);groups.set(id,g);
 }
 // Error practice can present only a subset, possibly in reverse attempt order.
 for(const g of groups.values())g.parts.sort((a,b)=>(a.group?.number??0)-(b.group?.number??0));
 return [...groups.values()];
}
export const groupCount=(problems:readonly Groupable[])=>groupProblems(problems).length;

// One candidate per group. Its first available part is the persisted adaptive ID.
export function groupCandidates<T extends Groupable>(problems:readonly T[]):T[]{
 return groupProblems(problems).map(g=>g.parts[0]);
}

export function aggregateStatus(statuses:TaskStatus[]):TaskStatus{
 if(!statuses.length)return 'untouched';
 if(statuses.every(s=>s===statuses[0]))return statuses[0];
 if(statuses.some(s=>s==='untouched'||s==='draft'))return 'draft';
 if(statuses.includes('incorrect'))return 'incorrect';
 if(statuses.includes('review'))return 'review';
 if(statuses.includes('skipped'))return 'skipped';
 return statuses.every(s=>s==='correct')?'correct':'draft';
}

export function partRefs(parts:readonly Groupable[],points:number):Exam['problems']{
 const total=parts.reduce((sum,p)=>sum+(p.group?.weight??1),0);
 return parts.map(p=>({id:p.id,points:points*(p.group?.weight??1)/total}));
}

// An exam may refer to a complete group by its source ID or to an individual answer ID.
// Reject overlapping references rather than awarding points twice.
export function expandExam(exam:Exam,problems:readonly Problem[]):Exam{
 const byId=new Map(problems.map(p=>[p.id,p]));
 const groups=new Map(groupProblems(problems).map(g=>[g.id,g.parts]));
 const seen=new Set<string>();const refs:Exam['problems']=[];
 for(const ref of exam.problems){
  const p=byId.get(ref.id);
  const parts=p?[p]:groups.get(ref.id);
  if(!parts?.length)throw Error('Invalid exam reference: '+ref.id);
  for(const entry of partRefs(parts,ref.points)){
   if(seen.has(entry.id))throw Error('Duplicate exam reference: '+entry.id);
   seen.add(entry.id);refs.push(entry);
  }
 }
 return {...exam,problems:refs};
}
