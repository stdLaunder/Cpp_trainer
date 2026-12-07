import {describe,it,expect} from 'vitest';
import {defaultConfig,eligibleProblems,configError,createCustomSession,sampleUnique,historicalWeakness,customExam} from '../src/engine/builder';
import {advanceAdaptive,initialAdaptive} from '../src/engine/adaptive';
import type {Attempt} from '../src/engine/storage';
const bank=[{id:'a',topic:'x',difficulty:1},{id:'b',topic:'x',difficulty:3},{id:'c',topic:'y',difficulty:4}];
const config={...defaultConfig(['x','y']),count:2};
const a=(id:string,correct:boolean):Attempt=>({problemId:id,response:{verdict:'OK',stdout:'',explanation:''},result:{verdictCorrect:correct,detailsCorrect:correct},timestamp:1});
describe('training builder',()=>{
 it('filters topic and difficulty together',()=>{expect(eligibleProblems(bank,{...config,topics:['x'],difficulty:'medium'},[]).map(p=>p.id)).toEqual(['b']);});
 it('selects only outstanding mistakes',()=>{expect(eligibleProblems(bank,{...config,selection:'mistakes'},[a('a',false),a('b',false),a('a',true)]).map(p=>p.id)).toEqual(['b']);});
 it('validates empty or oversized sets and timed settings',()=>{
  expect(configError(config,0)).toBeTruthy();expect(configError(config,1)).toBeTruthy();
  expect(configError({...config,format:'exam',count:'infinite'},3)).toBeTruthy();
  expect(configError({...config,format:'exam',duration:0},3)).toBeTruthy();
  expect(configError(config,3)).toBeUndefined();
 });
 it('samples without replacement',()=>{expect(sampleUnique(bank,3,{},()=>0).map(p=>p.id)).toEqual(['a','b','c']);});
 it('seeds adaptive weights from history and fixes exam set',()=>{
  expect(historicalWeakness(bank,[a('a',false),a('b',false),a('a',true)])).toEqual({x:3});
  const s=createCustomSession(bank,{...config,format:'exam',selection:'adaptive'},[a('a',false)],'id',()=>0)!;
  expect(s.ids).toEqual(['a','b']);expect(customExam(s).problems).toEqual([{id:'a',points:1},{id:'b',points:1}]);
 });
 it('keeps full eligible pool for live practice',()=>{
  const s=createCustomSession(bank,config,[],'id',()=>0)!;
  expect(s.ids).toEqual(['a','b','c']);
 });
 it('finite adaptive practice never repeats, random practice does not learn',()=>{
  let s=initialAdaptive(bank,0)!;
  s=advanceAdaptive(s,bank,'incorrect',0,{unique:true,learn:false});
  expect(s.currentId).toBe('b');expect(s.weakness).toEqual({});
  s=advanceAdaptive(s,bank,'incorrect',0,{unique:true});
  expect(s.currentId).toBe('c');expect(s.visited).toEqual(['a','b']);
 });
});
