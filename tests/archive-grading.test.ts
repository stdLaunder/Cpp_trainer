import {describe,it,expect} from 'vitest';
import {check} from '../src/engine/checker';
import {canSubmit} from '../src/engine/navigation';
describe('archive grading',()=>{
 it('requires manual review for explained correct output',()=>{expect(check({verdict:'OK',stdout:'3',requireExplanation:true},{verdict:'OK',stdout:'3',explanation:'why'})).toMatchObject({outputCorrect:true,detailsCorrect:null});expect(canSubmit({verdict:'OK',stdout:'3',explanation:''},true)).toBe(false);});
 it('accepts alternate RE only when explicitly allowed',()=>{const r={verdict:'RE' as const,stdout:'',explanation:'invalid delete'};expect(check({verdict:'UB',reason:'invalid-delete'},r).verdictCorrect).toBe(false);expect(check({verdict:'UB',reason:'invalid-delete',acceptedVerdicts:['RE'],requireExplanation:true},r)).toMatchObject({verdictCorrect:true,detailsCorrect:null});});
});

it('classifies unspecified order as UB according to the course without accepting OK',()=>{
 const a={verdict:'UB' as const,reason:'unspecified-order',lines:[16],requireExplanation:true};
 expect(check(a,{verdict:'OK',stdout:'3217',explanation:'order'}).verdictCorrect).toBe(false);
 expect(check(a,{verdict:'UB',stdout:'',explanation:'order',ubLine:16})).toMatchObject({verdictCorrect:true,lineCorrect:true,detailsCorrect:null});
 expect(check({...a,requireExplanation:false},{verdict:'UB',stdout:'',explanation:'',reasonMode:'guided',reasonId:'unspecified-order'}).reasonCorrect).toBe(true);
});
