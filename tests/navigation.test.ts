import { describe,it,expect } from 'vitest';
import { taskStatus,nextIndex,canSubmit } from '../src/engine/navigation';
import type { Problem,Response } from '../src/engine/types';
const p:Problem={id:'demo',title:'Demo',topic:'basics',tags:[],difficulty:1,standard:'cpp17',code:'',answer:{verdict:'OK',stdout:'5'},hints:[],explanation:''};
const ok:Response={verdict:'OK',stdout:'5',explanation:''};
const ub:Response={verdict:'UB',stdout:'',explanation:'reason'};
const u:Problem={...p,answer:{verdict:'UB',reason:'double-free',lines:[2]}};
describe('training navigation',()=>{
 it('does not disclose correctness during exams',()=>{expect(taskStatus(p,ok,true,false,true,false)).toBe('saved');expect(taskStatus(p,{...ok,stdout:'wrong'},true,false,true,false)).toBe('saved');});
 it('distinguishes draft, skipped and checked',()=>{expect(taskStatus(p,ok,false,false,false,false)).toBe('draft');expect(taskStatus(p,ok,false,true,false,false)).toBe('skipped');expect(taskStatus(p,ok,true,false,false,false)).toBe('correct');});
 it('marks wrong output',()=>{expect(taskStatus(p,{...ok,stdout:'4'},true,false,false,false)).toBe('incorrect');});
 it('allows self-review but never overrides wrong automatic detail',()=>{expect(taskStatus(u,ub,true,false,false,false)).toBe('review');expect(taskStatus(u,ub,true,false,false,false,true)).toBe('correct');expect(taskStatus(u,ub,true,false,false,false,false)).toBe('incorrect');expect(taskStatus(u,{...ub,ubLine:1},true,false,false,false,true)).toBe('incorrect');});
 it('requires reason in the selected mode',()=>{expect(canSubmit({...ub,explanation:''})).toBe(false);expect(canSubmit(ub)).toBe(true);expect(canSubmit({...ub,reasonMode:'guided'})).toBe(false);expect(canSubmit({...ub,reasonMode:'guided',reasonId:'double-free',explanation:''})).toBe(true);expect(canSubmit({...ub,reasonMode:'guided',reasonId:'unknown'})).toBe(false);});
 it('allows empty output',()=>{expect(canSubmit({...ok,stdout:''})).toBe(true);});
 it('does not navigate past the last task',()=>{expect(nextIndex(2,3)).toBe(2);expect(nextIndex(0,3)).toBe(1);});
});
