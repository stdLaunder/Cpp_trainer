import {describe,it,expect} from 'vitest';
import {problemPrompt} from '../src/engine/prompt';
describe('problem prompt visibility',()=>{
 it('does not disclose archive wording in training',()=>{
  expect(problemPrompt({prompt:'Объясните выбор каждой перегрузки.'},false)).toBeUndefined();
 });
 it('keeps archive wording even with a neutral override',()=>{
  const p={prompt:'Перечислите ошибки компиляции.',trainingPrompt:'Определите поведение.'};
  expect(problemPrompt(p,true)).toBe(p.prompt);
  expect(problemPrompt(p,false)).toBe(p.trainingPrompt);
 });
 it('does not invent a prompt in either mode',()=>{
  expect(problemPrompt({},true)).toBeUndefined();
  expect(problemPrompt({},false)).toBeUndefined();
 });
});
