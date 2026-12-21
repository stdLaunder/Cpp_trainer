import {describe,it,expect} from 'vitest';
import {check} from '../src/engine/checker';
import {canSubmit,taskStatus} from '../src/engine/navigation';
import {attemptStatus,errorKinds,mistakeIds} from '../src/engine/progress';
import {outcomeFor,advanceAdaptive,initialAdaptive} from '../src/engine/adaptive';
import {scoreTask} from '../src/engine/scoring';
import type {Problem,Response,Answer} from '../src/engine/types';

const base:Problem={id:'a',title:'A',topic:'basics',tags:[],difficulty:1,standard:'cpp17',code:'',answer:{verdict:'UB',reason:'double-free',lines:[3]},hints:[],explanation:''};
const blank:Response={verdict:'UB',stdout:'',explanation:'  '};
const options={allowOmittedExplanation:true};
describe('optional explanation in ordinary practice',()=>{
 it('permits a selected verdict and empty free or guided reason',()=>{
  expect(canSubmit(undefined,false,true)).toBe(false);
  expect(canSubmit(blank,false,true)).toBe(true);
  expect(canSubmit({...blank,reasonMode:'guided'},false,true)).toBe(true);
  expect(canSubmit({...blank,reasonMode:'guided',reasonId:'unknown'},false,true)).toBe(false);
  expect(canSubmit(blank,true,true)).toBe(true);
  expect(canSubmit(blank,true)).toBe(false);
  expect(canSubmit(blank)).toBe(false);
 });
 it('accepts omitted explanations for all error verdicts, including authored requirements',()=>{
  for(const [verdict,reason] of [['UB','double-free'],['CE','ambiguous-overload'],['RE','uncaught-exception']] as const){
   for(const requireExplanation of [false,true]){
    const answer:Answer={verdict,reason,requireExplanation};
    expect(check(answer,{...blank,verdict},options)).toMatchObject({verdictCorrect:true,detailsCorrect:true,reasonCorrect:null,explanationOmitted:true});
   }
  }
  expect(check(base.answer,{...blank,reasonMode:'guided'},options)).toMatchObject({detailsCorrect:true,explanationOmitted:true});
  // A stale hidden free-text draft must not prevent skipping the guided reason.
  expect(check(base.answer,{...blank,reasonMode:'guided',explanation:'draft'},options)).toMatchObject({detailsCorrect:true,explanationOmitted:true});
 });
 it('never forgives wrong verdicts, lines, outputs or selected reasons',()=>{
  expect(check(base.answer,{...blank,verdict:'CE'},options).verdictCorrect).toBe(false);
  expect(check(base.answer,{...blank,ubLine:2},options).detailsCorrect).toBe(false);
  expect(check(base.answer,{...blank,reasonMode:'guided',reasonId:'signed-overflow'},options).detailsCorrect).toBe(false);
  expect(check(base.answer,{...blank,reasonMode:'guided',reasonId:'double-free'},options)).toMatchObject({detailsCorrect:true,reasonCorrect:true});
  const ok:Answer={verdict:'OK',stdout:'5',requireExplanation:true};
  expect(check(ok,{...blank,verdict:'OK',stdout:'5'},options)).toMatchObject({detailsCorrect:true,outputCorrect:true,explanationOmitted:true});
  expect(check(ok,{...blank,verdict:'OK',stdout:'4'},options).detailsCorrect).toBe(false);
  expect(check(ok,{...blank,verdict:'OK',stdout:'5',explanation:'why'},options).detailsCorrect).toBeNull();
 });
 it('keeps self-review for provided explanations and strict exam grading',()=>{
  expect(check(base.answer,{...blank,explanation:'why'},options).detailsCorrect).toBeNull();
  expect(check(base.answer,blank).detailsCorrect).toBeNull();
  expect(check(base.answer,blank,{allowGuided:false,allowOmittedExplanation:true}).detailsCorrect).toBeNull();
  expect(taskStatus(base,blank,true,false,false,false)).toBe('incorrect');
  expect(taskStatus(base,{...blank,explanation:'why'},true,false,false,false,undefined,true)).toBe('review');
  expect(taskStatus(base,{...blank,explanation:'why'},true,false,false,false,false,true)).toBe('incorrect');
  expect(scoreTask(base,2,blank).earned).toBe(1);
 });
 it('counts omission consistently in progress and adaptive learning without changing older results',()=>{
  const result=check(base.answer,blank,options);
  const oldAttempt={problemId:'a',response:blank,result:check(base.answer,blank),timestamp:0};
  const attempt={...oldAttempt,result,timestamp:1};
  expect(attemptStatus(oldAttempt)).toBe('incorrect');
  expect(attemptStatus(attempt)).toBe('correct');
  expect(errorKinds(attempt)).toEqual([]);
  expect(mistakeIds([oldAttempt,attempt],new Set(['a']))).toEqual([]);
  const status=taskStatus(base,blank,true,false,false,false,undefined,true);
  expect(status).toBe('correct');
  const state=initialAdaptive([base],0,{basics:2})!;
  expect(advanceAdaptive(state,[base],outcomeFor(status),0)).toMatchObject({counts:{correct:1,incorrect:0},weakness:{basics:1}});
 });
});
