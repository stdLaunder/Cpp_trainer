import {describe,it,expect} from 'vitest';
import {scoreTask,scoreExam} from '../src/engine/scoring';
import type {Answer,Problem,Response,Exam} from '../src/engine/types';
const problem=(answer:Answer):Problem=>({id:'a',title:'A',topic:'basics',tags:[],difficulty:1,standard:'cpp17',code:'',answer,hints:[],explanation:''});
const ok:Response={verdict:'OK',stdout:'AB',explanation:'why'};
const ub:Response={verdict:'UB',stdout:'',explanation:'why'};
describe('exam training scores',()=>{
 it('gives zero for missing or incorrect verdict',()=>{
  const p=problem({verdict:'OK',stdout:'AB'});
  expect(scoreTask(p,2)).toMatchObject({earned:0,pending:0,status:'unanswered'});
  expect(scoreTask(p,2,ub,true)).toMatchObject({earned:0,pending:0,status:'incorrect'});
 });
 it('grades output including alternatives and partial verdict points',()=>{
  const p=problem({verdict:'OK',stdout:'AB',stdoutAlternatives:['BA']});
  expect(scoreTask(p,2,{...ok,stdout:'BA'})).toMatchObject({earned:2,status:'correct'});
  expect(scoreTask(p,2,{...ok,stdout:'wrong'})).toMatchObject({earned:1,status:'partial'});
 });
 it('keeps mandatory explanation points pending until self-review',()=>{
  const p=problem({verdict:'OK',stdout:'AB',requireExplanation:true});
  expect(scoreTask(p,2,ok)).toMatchObject({earned:1.5,pending:.5,status:'review'});
  expect(scoreTask(p,2,ok,true)).toMatchObject({earned:2,pending:0,status:'correct'});
  expect(scoreTask(p,2,ok,false)).toMatchObject({earned:1.5,pending:0,status:'partial'});
  expect(scoreTask(p,2,{...ok,explanation:' '},true)).toMatchObject({earned:1.5,pending:0});
  expect(scoreTask(p,2,{...ok,stdout:'wrong'},true)).toMatchObject({earned:1,pending:0});
 });
 it('handles error reasons, optional lines and archived alternative verdict',()=>{
  const p=problem({verdict:'UB',reason:'invalid-delete',lines:[3],acceptedVerdicts:['RE']});
  expect(scoreTask(p,2,ub)).toMatchObject({earned:1,pending:1});
  expect(scoreTask(p,2,ub,true)).toMatchObject({earned:2,pending:0});
  expect(scoreTask(p,2,{...ub,ubLine:4},true)).toMatchObject({earned:1,pending:0});
  expect(scoreTask(p,2,{...ub,explanation:''},true)).toMatchObject({earned:1,pending:0});
  expect(scoreTask(p,2,{...ub,verdict:'RE',errorLine:3},true)).toMatchObject({earned:2,pending:0});
 });
 it('sums original point maxima without assuming equal weights',()=>{
  const p=problem({verdict:'OK',stdout:'AB'});
  const q={...problem({verdict:'UB',reason:'invalid-delete'}),id:'b'};
  const e:Exam={id:'e',title:'E',year:2025,variant:1,duration:90,problems:[{id:'a',points:1},{id:'b',points:3}]};
  expect(scoreExam(e,[p,q],{a:ok,b:ub},{})).toMatchObject({max:4,earned:2.5,pending:1.5,unanswered:0});
 });
});
