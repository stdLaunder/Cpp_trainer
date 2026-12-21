import {describe,it,expect} from 'vitest';
import {applyEdits,changedLines,expandProblem,groupProblems,groupCandidates,groupCount,aggregateStatus,expandExam} from '../src/engine/multipart';
import {createCustomSession,customExam,defaultConfig} from '../src/engine/builder';
import {scoreExam} from '../src/engine/scoring';
import {advanceAdaptive,initialAdaptive,outcomeFor} from '../src/engine/adaptive';
import type {MultipartProblem,Problem,Exam} from '../src/engine/types';

const source:MultipartProblem={id:'group',title:'Example',topic:'basics',tags:[],difficulty:2,standard:'cpp23',code:'int x = 1;\nint main() {}\n',
 parts:[
  {id:'base',answer:{verdict:'OK',stdout:''},hints:[],explanation:'base',weight:1},
  {id:'two',change:'Use 2',edits:[{find:'= 1',replace:'= 2'}],answer:{verdict:'OK',stdout:''},hints:[],explanation:'two',weight:2},
  {id:'three',change:'Use 3',edits:[{find:'= 1',replace:'= 3'}],answer:{verdict:'CE',reason:'syntax-error',lines:[1]},hints:[],explanation:'three',weight:3},
 ]};
const units=expandProblem(source);
const single:Problem={id:'solo',title:'Solo',topic:'basics',tags:[],difficulty:2,standard:'cpp23',code:'int main() {}',answer:{verdict:'OK',stdout:''},hints:[],explanation:'solo'};
const bank=[single,...units];
const exam:Exam={id:'exam',title:'Exam',year:2026,variant:1,duration:30,problems:[{id:'group',points:6},{id:'solo',points:1}]};

describe('multipart tasks',()=>{
 it('expands independent edits, keeps stable IDs, preserves original and maps changed lines',()=>{
  expect(units.map(p=>p.id)).toEqual(['group--base','group--two','group--three']);
  expect(units.map(p=>p.code)).toEqual(['int x = 1;\nint main() {}\n','int x = 2;\nint main() {}\n','int x = 3;\nint main() {}\n']);
  expect(units.map(p=>p.group?.changedLines)).toEqual([[],[1],[1]]);
  expect(source.code).toBe('int x = 1;\nint main() {}\n');
  expect(expandProblem(single)).toEqual([single]);
 });
 it('supports explicitly chained changes relative to an earlier part without changing independent parts',()=>{
  const chained=expandProblem({...source,parts:[...source.parts,{id:'chain',from:'two',change:'Use 4',edits:[{find:'= 2',replace:'= 4'}],answer:{verdict:'OK',stdout:''},hints:[],explanation:'four'}]});
  expect(chained[3].code).toBe('int x = 4;\nint main() {}\n');
  expect(chained[3].group).toMatchObject({from:2,changedLines:[1]});
  expect(chained[2].code).toContain('= 3');
  expect(()=>expandProblem({...source,parts:[source.parts[0],{...source.parts[1],from:'three'},source.parts[2]]})).toThrow();
 });
 it('supports insertions, deletions and exact-match replacements without marking shifted lines',()=>{
  expect(applyEdits('a\nb\nc',[{find:'b\n',replace:''}])).toBe('a\nc');
  expect(changedLines('a\nb\nc','a\ninsert\nb\nc')).toEqual([2]);
  expect(changedLines('a\nb\nc','a\nc')).toEqual([]);
  expect(()=>applyEdits('x x',[{find:'x',replace:'y'}])).toThrow();
  expect(()=>applyEdits('x',[{find:'missing',replace:'y'}])).toThrow();
 });
 it('rejects duplicate parts, ambiguous edits, missing descriptions and invalid modified line numbers',()=>{
  expect(()=>expandProblem({...source,parts:[source.parts[0],source.parts[0]]})).toThrow();
  expect(()=>expandProblem({...source,parts:[source.parts[0],{...source.parts[1],change:undefined}]})).toThrow();
  expect(()=>expandProblem({...source,parts:[source.parts[0],{...source.parts[2],answer:{verdict:'CE',reason:'syntax-error',lines:[3]}}]})).toThrow();
  expect(()=>expandProblem({...source,parts:[source.parts[0],{...source.parts[1],code:'x'}]})).toThrow();
 });
 it('groups answers with a stable representative, preserving a selected mistake subset',()=>{
  expect(groupCount(bank)).toBe(2);
  expect(groupCandidates(bank).map(p=>p.id)).toEqual(['solo','group--base']);
  expect(groupProblems([units[2],single,units[1]])[0].parts.map(p=>p.id)).toEqual(['group--two','group--three']);
 });
 it('allocates an exam maximum among weighted parts, independently scores each answer and rejects overlap',()=>{
  const expanded=expandExam(exam,bank);
  expect(expanded.problems).toEqual([{id:'group--base',points:1},{id:'group--two',points:2},{id:'group--three',points:3},{id:'solo',points:1}]);
  const result=scoreExam(expanded,bank,{'group--base':{verdict:'OK',stdout:'',explanation:''},'group--two':{verdict:'OK',stdout:'wrong',explanation:''}},{});
  expect(result.max).toBe(7);
  expect(result.earned).toBe(2);
  expect(result.unanswered).toBe(2);
  expect(()=>expandExam({...exam,problems:[...exam.problems,{id:'group--base',points:1}]},bank)).toThrow();
  expect(()=>expandExam({...exam,problems:[{id:'missing',points:1}]},bank)).toThrow();
 });
 it('uses whole groups for builder limits and allocates one point across the selected parts',()=>{
  const config={...defaultConfig(['basics']),count:1,format:'exam' as const};
  const session=createCustomSession(bank,config,[],'session',()=>0.99)!;
  expect(session.ids).toEqual(units.map(p=>p.id));
  const custom=customExam(session,units);
  expect(custom.problems.map(p=>p.points)).toEqual([1/6,2/6,3/6]);
  expect(createCustomSession(bank,{...config,count:3},[],'s',()=>0)).toBeNull();
 });
 it('draws one group, then changes adaptive weights once and does not draw another part of it',()=>{
  const candidates=groupCandidates(bank);
  const state=initialAdaptive(candidates,0.99)!;
  expect(state.currentId).toBe('group--base');
  expect(aggregateStatus(['correct','untouched'])).toBe('draft');
  expect(aggregateStatus(['correct','skipped'])).toBe('skipped');
  expect(aggregateStatus(['correct','incorrect','review'])).toBe('incorrect');
  const next=advanceAdaptive(state,candidates,outcomeFor(aggregateStatus(['correct','incorrect','correct'])),0,{unique:true});
  expect(next.currentId).toBe('solo');
  expect(next.counts.incorrect).toBe(1);
  expect(next.weakness.basics).toBe(2);
 });
});
