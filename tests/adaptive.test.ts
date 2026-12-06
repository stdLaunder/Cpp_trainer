import {describe,it,expect} from 'vitest';
import {initialAdaptive,advanceAdaptive,pickProblem,candidates,weight,restoreAdaptive,outcomeFor,completedCount} from '../src/engine/adaptive';
const bank=[{id:'a',topic:'x'},{id:'b',topic:'x'},{id:'c',topic:'y'},{id:'d',topic:'y'},{id:'e',topic:'z'},{id:'f',topic:'z'},{id:'g',topic:'y'}];
describe('adaptive selection',()=>{
 it('starts uniformly over individual problems',()=>{
  expect(pickProblem(bank,{},[],0)).toBe('a');
  expect(pickProblem(bank,{},[],.99)).toBe('g');
  expect(initialAdaptive([],0)).toBeNull();
 });
 it('increases relative sampling probability after an error',()=>{
  const start=initialAdaptive(bank,0)!;
  const next=advanceAdaptive(start,bank,'incorrect',0);
  expect(next.weakness.x).toBe(2);
  expect(next.currentId).toBe('b');
  const count=(weakness:Record<string,number>)=>Array.from({length:600},(_,i)=>pickProblem(bank,weakness,['a'],(i+.5)/600)).filter(id=>id==='b').length;
  expect(count({})).toBe(100);
  expect(count(next.weakness)).toBe(225);
 });
 it('reduces weakness on a correct response, bounded at zero and four',()=>{
  let s=initialAdaptive(bank,0)!;
  s={...s,weakness:{x:4}};
  expect(advanceAdaptive(s,bank,'incorrect',0).weakness.x).toBe(4);
  expect(advanceAdaptive(s,bank,'correct',0).weakness.x).toBe(3);
  expect(advanceAdaptive({...s,weakness:{}},bank,'correct',0).weakness.x).toBe(0);
  expect(weight({x:4},'x')).toBe(5);
 });
 it('does not infer errors from skipped or unreviewed answers',()=>{
  const s=initialAdaptive(bank,0)!;
  for(const outcome of ['review','skipped'] as const){
   const next=advanceAdaptive(s,bank,outcome,0);
   expect(next.weakness).toEqual({});
   expect(next.counts[outcome]).toBe(1);
   expect(completedCount(next)).toBe(1);
  }
  expect(outcomeFor('draft')).toBe('skipped');
  expect(outcomeFor('incorrect')).toBe('incorrect');
 });
 it('avoids the last five tasks and handles small banks',()=>{
  expect(candidates(bank,['a','b','c','d','e']).map(p=>p.id)).toEqual(['f','g']);
  expect(pickProblem(bank.slice(0,2),{},['b','a'],0)).toBe('b');
  expect(pickProblem(bank.slice(0,1),{},['a'],0)).toBe('a');
 });
 it('restores by id even when order changes or task disappears',()=>{
  const s=initialAdaptive(bank,0)!;
  expect(restoreAdaptive(s,[...bank].reverse(),.9)).toEqual(s);
  expect(restoreAdaptive(s,bank.slice(1),0)?.currentId).toBe('b');
 });
});
