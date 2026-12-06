import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import AnswerFeedback from '../src/components/AnswerFeedback';
import CodeViewer from '../src/components/CodeViewer';
import {check} from '../src/engine/checker';
import type {Problem,Response} from '../src/engine/types';

const ub:Problem={id:'fixture',title:'Fixture',topic:'basics',tags:[],difficulty:1,standard:'cpp17',code:'',answer:{verdict:'UB',reason:'double-free',lines:[2]},hints:[],explanation:'Эталон'};
const response:Response={verdict:'UB',stdout:'',explanation:'Мой ответ',ubLine:1};
const render=(p:Problem,r:Response)=>renderToStaticMarkup(createElement(AnswerFeedback,{problem:p,response:r,result:check(p.answer,r),onReview:()=>{}}));
describe('answer feedback rendering',()=>{
 it('offers self-review only when an explanation was provided',()=>{
  expect(render(ub,response)).toContain('Обоснование верно');
  const html=render(ub,{...response,explanation:''});
  expect(html).toContain('Обоснование не предоставлено');
  expect(html).not.toContain('Обоснование верно');
 });
 it('renders independently graded details and allowed lines',()=>{
  const html=render(ub,{...response,reasonMode:'guided',reasonId:'double-free'});
  expect(html).toContain('check-bad');
  expect(html).toContain('check-good');
  expect(html).toContain('Допустимые строки');
  expect(html).not.toContain('Самопроверка обоснования');
 });
 it('renders all accepted outputs',()=>{
  const html=render({...ub,answer:{verdict:'OK',stdout:'AB',stdoutAlternatives:['BA']}},{...response,verdict:'OK',stdout:'BA'});
  expect(html).toContain('<pre>AB</pre>');
  expect(html).toContain('<pre>BA</pre>');
 });
 it('does not highlight reference lines when they have not been supplied',()=>{
  const props={lines:[[{content:'a'}],[{content:'b'}]],standard:'cpp17',selectable:true,selected:1,onSelect:()=>{}};
  expect(renderToStaticMarkup(createElement(CodeViewer,props))).not.toContain('accepted-line');
  const html=renderToStaticMarkup(createElement(CodeViewer,{...props,selectable:false,accepted:[2]}));
  expect(html).toContain('accepted-line');
  expect(html).toContain('wrong-line');
 });
});
