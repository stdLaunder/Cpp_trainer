import type {Problem} from './types';
import type {TaskStatus} from './navigation';

type Candidate = Pick<Problem,'id'|'topic'>;
export type Outcome = 'correct'|'incorrect'|'review'|'skipped';
export interface AdaptiveState {
 currentId:string;
 recent:string[];
 weakness:Record<string,number>;
 counts:Record<Outcome,number>;
 visited?:string[];
}

export function weight(weakness:Record<string,number>,topic:string):number {
 return 1+Math.max(0,Math.min(4,weakness[topic]??0));
}
export function candidates(problems:Candidate[],recent:string[]):Candidate[]{
 // Leave at least one candidate even in small banks. Avoid the most recent tasks.
 const excluded=new Set(recent.filter(id=>problems.some(p=>p.id===id)).slice(-Math.min(5,Math.max(0,problems.length-1))));
 if(problems.length<=1)return problems;
 const fresh=problems.filter(p=>!excluded.has(p.id));
 return fresh.length?fresh:problems.filter(p=>p.id!==recent.at(-1));
}
export function pickProblem(problems:Candidate[],weakness:Record<string,number>,recent:string[],random:number):string|undefined {
 const pool=candidates(problems,recent);
 const total=pool.reduce((sum,p)=>sum+weight(weakness,p.topic),0);
 if(!total)return undefined;
 let cursor=Math.max(0,Math.min(random,1-Number.EPSILON))*total;
 for(const p of pool){cursor-=weight(weakness,p.topic);if(cursor<0)return p.id;}
 return pool.at(-1)?.id;
}
export function initialAdaptive(problems:Candidate[],random:number,weakness:Record<string,number>={}):AdaptiveState|null {
 const currentId=pickProblem(problems,weakness,[],random);
 return currentId?{currentId,recent:[],weakness:{...weakness},counts:{correct:0,incorrect:0,review:0,skipped:0}}:null;
}
export function outcomeFor(status:TaskStatus):Outcome {
 return status==='correct'?'correct':status==='incorrect'?'incorrect':status==='review'?'review':'skipped';
}
export function advanceAdaptive(state:AdaptiveState,problems:Candidate[],outcome:Outcome,random:number,options:{unique?:boolean;learn?:boolean}={}):AdaptiveState {
 const current=problems.find(p=>p.id===state.currentId);
 const weakness={...state.weakness};
 if(options.learn!==false&&current&&(outcome==='correct'||outcome==='incorrect')){
  const previous=weight(weakness,current.topic)-1;
  weakness[current.topic]=Math.max(0,Math.min(4,previous+(outcome==='incorrect'?2:-1)));
 }
 const recent=[...state.recent.filter(id=>id!==state.currentId),state.currentId].slice(-5);
 const visited=options.unique?[...new Set([...(state.visited??[]),state.currentId])]:undefined;
 const pool=visited?problems.filter(p=>!visited.includes(p.id)):problems;
 const currentId=pickProblem(pool,weakness,recent,random)??state.currentId;
 return {currentId,recent,weakness,counts:{...state.counts,[outcome]:state.counts[outcome]+1},...(visited?{visited}:{})};
}
export function restoreAdaptive(saved:AdaptiveState|null|undefined,problems:Candidate[],random:number,weakness:Record<string,number>={}):AdaptiveState|null {
 if(!saved)return initialAdaptive(problems,random,weakness);
 if(problems.some(p=>p.id===saved.currentId))return saved;
 const pool=saved.visited?problems.filter(p=>!saved.visited!.includes(p.id)):problems;
 const currentId=pickProblem(pool,saved.weakness,saved.recent,random);
 return currentId?{...saved,currentId}:null;
}
export function completedCount(state:AdaptiveState):number {
 return Object.values(state.counts).reduce((sum,n)=>sum+n,0);
}
