import {describe,it,expect} from 'vitest';
import {check,normalizeOutput} from '../src/engine/checker';
import type {Response,Answer} from '../src/engine/types';
const ub:Response={verdict:'UB',stdout:'',explanation:'x'};
const guided:Response={...ub,reasonMode:'guided',reasonId:'double-free'};
const answer:Answer={verdict:'UB',reason:'double-free',lines:[3,5],reasonAliases:['invalid-delete']};
describe('checker',()=>{
 it('checks stdout',()=>{expect(check({verdict:'OK',stdout:'5'},{verdict:'OK',stdout:'5\n',explanation:''})).toEqual({verdictCorrect:true,detailsCorrect:true,outputCorrect:true});});
 it('preserves spaces and ignores one final newline',()=>{expect(normalizeOutput('5 ')).toBe('5 ');expect(normalizeOutput('5\r\n')).toBe('5');expect(normalizeOutput('5\n\n')).toBe('5\n');});
 it('accepts multiple complete outputs',()=>{const a:Answer={verdict:'OK',stdout:'AB',stdoutAlternatives:['BA','']};for(const stdout of ['AB','BA',''])expect(check(a,{...ub,verdict:'OK',stdout}).outputCorrect).toBe(true);expect(check(a,{...ub,verdict:'OK',stdout:'A B'}).detailsCorrect).toBe(false);});
 it('rejects wrong verdict without grading details',()=>{expect(check({verdict:'OK',stdout:'5'},ub)).toEqual({verdictCorrect:false,detailsCorrect:false});});
 it('never grades free text automatically',()=>{expect(check(answer,{...ub,ubLine:3}).detailsCorrect).toBeNull();expect(check(answer,{...ub,reasonId:'double-free'}).reasonCorrect).toBeNull();});
 it('grades both accepted lines and aliases',()=>{expect(check(answer,{...guided,ubLine:3}).detailsCorrect).toBe(true);expect(check(answer,{...guided,ubLine:5,reasonId:'invalid-delete'})).toMatchObject({lineCorrect:true,reasonCorrect:true,detailsCorrect:true});});
 it('keeps line selection optional',()=>{expect(check(answer,guided)).toMatchObject({lineCorrect:null,reasonCorrect:true,detailsCorrect:true});});
 it('flags wrong lines independently',()=>{expect(check(answer,{...guided,ubLine:2})).toMatchObject({lineCorrect:false,reasonCorrect:true,detailsCorrect:false});});
 it('flags wrong reasons independently',()=>{expect(check(answer,{...guided,ubLine:3,reasonId:'signed-overflow'})).toMatchObject({lineCorrect:true,reasonCorrect:false,detailsCorrect:false});});
 it('supports legacy and custom reasons without invented grades',()=>{expect(check({verdict:'UB',reason:'custom'},guided)).toMatchObject({lineCorrect:null,reasonCorrect:null,detailsCorrect:null});});
 it('does not use guided reason for exam grading',()=>{expect(check(answer,guided,{allowGuided:false}).reasonCorrect).toBeNull();});
});
