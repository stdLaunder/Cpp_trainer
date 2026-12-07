import {describe,it,expect} from 'vitest';
import {accuracy,attemptStatus,errorKinds,mistakeIds,progress,type ProblemMeta} from '../src/engine/progress';
import {applyAttemptReview,type Attempt} from '../src/engine/storage';
const bank:ProblemMeta[]=[{id:'a',title:'A',topic:'basics',verdict:'OK'},{id:'b',title:'B',topic:'lifetime',verdict:'UB',reason:'invalid-delete'}];
const make=(id:string,problemId:string,result:Attempt['result'],extra:Partial<Attempt>={}):Attempt=>({id,problemId,response:{verdict:'OK',stdout:'',explanation:'why'},result,timestamp:1,...extra});
const correct={verdictCorrect:true,detailsCorrect:true};
const wrong={verdictCorrect:true,detailsCorrect:false,outputCorrect:false};
const pending={verdictCorrect:true,detailsCorrect:null};
describe('progress',()=>{
 it('excludes pending reviews from accuracy and keeps absent explanation wrong',()=>{
  const a=make('1','a',pending);
  expect(attemptStatus(a)).toBe('pending');
  expect(attemptStatus({...a,response:{...a.response,explanation:' '}})).toBe('incorrect');
  const p=progress([a,make('2','a',correct),make('3','b',wrong)],bank);
  expect(p.overall).toMatchObject({attempts:3,correct:1,incorrect:1,pending:1});
  expect(accuracy(p.overall)).toBe(50);
  expect(accuracy(progress([a],bank).overall)).toBeNull();
 });
 it('updates only the selected manual attempt and never overrides automated failure',()=>{
  const a=make('1','a',pending),b=make('2','a',pending),c=make('3','b',wrong);
  const reviewed=applyAttemptReview([a,b,c],'1',true);
  expect(reviewed.map(attemptStatus)).toEqual(['correct','pending','incorrect']);
  expect(applyAttemptReview(reviewed,'3',true)).toEqual(reviewed);
  expect(applyAttemptReview(reviewed,'1',false).map(attemptStatus)).toEqual(['incorrect','pending','incorrect']);
 });
 it('keeps mistakes open through pending attempts and closes them on full success',()=>{
  const ids=new Set(['a','b']);
  const a=make('1','a',wrong),b=make('2','a',pending),c=make('3','a',correct);
  expect(mistakeIds([b],ids)).toEqual([]);
  expect(mistakeIds([a,b],ids)).toEqual(['a']);
  expect(mistakeIds([a,b,c],ids)).toEqual([]);
  expect(mistakeIds([a,c,a],ids)).toEqual(['a']);
 });
 it('computes unique coverage, last status, streaks and unknown IDs',()=>{
  const a=make('1','a',correct),b=make('2','b',correct),c=make('3','a',wrong);
  const p=progress([a,b,c,make('4','removed',wrong),b],bank);
  expect(p).toMatchObject({unique:2,mastered:1,streak:1,bestStreak:2,unknown:1,mistakes:['a']});
  expect(p.perTopic.basics).toMatchObject({bank:1,mastered:0,attempts:2});
  expect(p.mechanisms[0]).toMatchObject({reason:'invalid-delete',attempts:2});
 });
 it('distinguishes checked error details and does not infer a cause after wrong classification',()=>{
  expect(errorKinds(make('1','a',{verdictCorrect:false,detailsCorrect:false}))).toEqual(['verdict']);
  expect(errorKinds(make('2','b',{verdictCorrect:true,detailsCorrect:false,lineCorrect:false,reasonCorrect:false}))).toEqual(['line','reason']);
  expect(errorKinds(make('3','a',pending,{review:false}))).toEqual(['explanation']);
  expect(errorKinds(make('4','a',{verdictCorrect:true,detailsCorrect:false}))).toEqual(['other']);
 });
 it('counts accepted alternate verdicts using stored result, without altering matrix',()=>{
  const a=make('1','b',correct,{response:{verdict:'RE',stdout:'',explanation:'why'}});
  const p=progress([a],bank);
  expect(p.overall.correct).toBe(1);expect(p.confusion.UB.RE).toBe(1);
 });
});
