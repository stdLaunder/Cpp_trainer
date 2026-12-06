import {describe,it,expect} from 'vitest';
import {check} from '../src/engine/checker';
import {canSubmit,taskStatus} from '../src/engine/navigation';
import {reasonsFor,reasonLabel} from '../src/engine/reasons';
import {selectedLine,type Answer,type ErrorVerdict,type Response,type Problem} from '../src/engine/types';
const cases=[{verdict:'CE',reason:'ambiguous-overload',alias:'no-matching-overload',wrong:'syntax-error'},{verdict:'RE',reason:'uncaught-exception',alias:'bad-cast',wrong:'abort'}] as const;
describe.each(cases)('$verdict checking',({verdict,reason,alias,wrong})=>{
 const answer:Answer={verdict,reason,lines:[3,5],reasonAliases:[alias]};
 const free:Response={verdict,stdout:'',explanation:'reason',errorLine:3};
 const guided:Response={...free,reasonMode:'guided',reasonId:reason};
 const p:Problem={id:'fixture',title:'Fixture',topic:'basics',tags:[],difficulty:1,standard:'cpp17',code:'',answer,hints:[],explanation:''};
 it('requires an explanation in free mode and checks guided mode',()=>{
   expect(canSubmit({...free,explanation:''})).toBe(false);expect(canSubmit(free)).toBe(true);
   expect(canSubmit(guided)).toBe(true);expect(canSubmit({...guided,reasonId:'double-free'})).toBe(false);
 });
 it('grades lines and reasons independently, including aliases',()=>{
   expect(check(answer,guided)).toMatchObject({lineCorrect:true,reasonCorrect:true,detailsCorrect:true});
   expect(check(answer,{...guided,errorLine:5,reasonId:alias}).detailsCorrect).toBe(true);
   expect(check(answer,{...guided,errorLine:4})).toMatchObject({lineCorrect:false,reasonCorrect:true,detailsCorrect:false});
   expect(check(answer,{...guided,reasonId:wrong})).toMatchObject({lineCorrect:true,reasonCorrect:false,detailsCorrect:false});
 });
 it('does not require a line or automatically grade free text',()=>{
   expect(check(answer,{...guided,errorLine:undefined}).lineCorrect).toBeNull();
   expect(check(answer,free).detailsCorrect).toBeNull();
   expect(check(answer,guided,{allowGuided:false}).reasonCorrect).toBeNull();
   expect(check({verdict,reason:'custom'},guided).detailsCorrect).toBeNull();
 });
 it('preserves self-review and exam privacy',()=>{
   expect(taskStatus(p,free,true,false,false,false)).toBe('review');
   expect(taskStatus(p,free,true,false,false,false,true)).toBe('correct');
   expect(taskStatus(p,{...free,errorLine:4},true,false,false,false,true)).toBe('incorrect');
   expect(taskStatus(p,guided,true,false,true,false)).toBe('saved');
 });
});
it('keeps verdict-specific lists and legacy UB line',()=>{
 for(const v of ['UB','CE','RE'] as ErrorVerdict[])expect(new Set(reasonsFor(v).map(x=>x.id)).size).toBe(reasonsFor(v).length);
 expect(reasonsFor('RE').some(x=>x.id==='null-dereference')).toBe(false);
 expect(reasonLabel('ambiguous-overload','CE')).not.toBe('ambiguous-overload');
 expect(selectedLine({verdict:'UB',stdout:'',explanation:'',ubLine:7})).toBe(7);
 expect(selectedLine({verdict:'CE',stdout:'',explanation:'',ubLine:7})).toBeUndefined();
});
