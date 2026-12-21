import { useEffect, useRef, useState } from 'react';
import type { Problem, Response, Verdict, Exam } from '../engine/types';
import type { HighlightedCode } from '../engine/highlight';
import { check } from '../engine/checker';
import { saveAttempt,reviewAttempt } from '../engine/storage';
import { canSubmit, nextIndex, taskStatus, type TaskStatus } from '../engine/navigation';
import CodeViewer from './CodeViewer';
import {advanceAdaptive,completedCount,outcomeFor,restoreAdaptive,type AdaptiveState} from '../engine/adaptive';
import {problemPrompt} from '../engine/prompt';
import ExamResults from './ExamResults';
import {topics} from '../engine/topics';
import AnswerFeedback from './AnswerFeedback';
import { selectedLine } from '../engine/types';
import { reasonsFor } from '../engine/reasons';
import {aggregateStatus,groupCandidates,groupProblems} from '../engine/multipart';

const verdicts: Verdict[] = ['UB','CE','RE','OK'];
const labels: Record<Verdict,string> = {
  UB:'Undefined Behavior', CE:'Compilation Error', RE:'Runtime Error', OK:'Корректно',
};
const statusLabels: Record<TaskStatus,string> = {
  untouched:'Нет ответа', draft:'Черновик', skipped:'Пропущена',
  correct:'Верно', incorrect:'Ошибка', review:'Нужна самопроверка', saved:'Ответ сохранён',
};

type State = {
  index:number; responses:Record<string,Response>; submitted:string[];
  finished:boolean; deadline:number|null; hints:Record<string,number>; skipped:string[]; reviews:Record<string,boolean>; adaptive:AdaptiveState|null; attemptIds:Record<string,string>;
};
const initial = ():State => ({
  index:0, responses:{}, submitted:[], finished:false, deadline:null, hints:{}, skipped:[], reviews:{}, adaptive:null, attemptIds:{},
});

interface Props { problems:Problem[]; highlighted:HighlightedCode[]; sessionKey:string; exam?:Exam; archiveReview?:boolean; hideTopic?:boolean; adaptive?:boolean; adaptiveLimit?:number; adaptiveLearn?:boolean; initialWeakness?:Record<string,number>; customExam?:boolean; requireExplanation?:boolean }

export default function Trainer({problems,highlighted,sessionKey,exam,archiveReview=false,hideTopic=false,adaptive=false,adaptiveLimit,adaptiveLearn=true,initialWeakness,customExam=false,requireExplanation=false}:Props) {
  const key='cpp-trainer:v1:session:'+sessionKey;
  const [s,setS]=useState<State>(initial);
  const [ready,setReady]=useState(false);
  const [now,setNow]=useState(0);
  const finishing=useRef(false);
  const groups=groupProblems(problems);
  const candidates=groupCandidates(problems);
  const indices=new Map(problems.map((q,i)=>[q.id,i]));
  useEffect(()=>{
    let restored=initial();
    try{
      const raw=localStorage.getItem(key);
      if(raw){
        const stored=JSON.parse(raw) as Partial<State>;
        if(typeof stored.index==='number'&&stored.index>=0&&stored.index<problems.length)
          restored={...restored,...stored};
        else if(adaptive&&stored.adaptive)
          restored={...restored,...stored,index:0};
      }
    }catch{}
    if(adaptive){
      const previousId=restored.adaptive?.currentId;
      restored.adaptive=restoreAdaptive(restored.adaptive,candidates,Math.random(),initialWeakness);
      if(previousId!==restored.adaptive?.currentId)
        restored={...initial(),adaptive:restored.adaptive};
    }
    setS(restored);
    setReady(true);setNow(Date.now());
  },[key,problems.length,adaptive]);
  useEffect(()=>{
    if(ready)try{localStorage.setItem(key,JSON.stringify(s));}catch{}
  },[s,ready,key]);
  useEffect(()=>{
    if(!exam||!s.deadline||s.finished)return;
    const tick=()=>setNow(Date.now());
    tick();const id=setInterval(tick,1000);return()=>clearInterval(id);
  },[exam,s.deadline,s.finished]);

  const adaptiveGroup=adaptive?(groups.find(g=>g.parts[0].id===s.adaptive?.currentId)??groups[0]):undefined;
  const localPartIndex=adaptiveGroup?Math.min(s.index,adaptiveGroup.parts.length-1):0;
  const problemIndex=adaptiveGroup?(indices.get(adaptiveGroup.parts[localPartIndex].id)??0):s.index;
  const p=problems[problemIndex]??problems[0];
  const currentGroup=adaptiveGroup??groups.find(g=>g.id===(p?.group?.id??p?.id));
  const groupIndex=groups.findIndex(g=>g.id===currentGroup?.id);
  const response=p?s.responses[p.id]:undefined;
  const line=selectedLine(response);
  const visible=s.finished||(!exam&&!!p&&s.submitted.includes(p.id));
  // Timed exams, archive review and explicitly strict custom practice keep the old rubric.
  const allowOmittedExplanation=!exam&&!archiveReview&&!requireExplanation;
  const result=p&&response&&visible?check(p.answer,response,{allowGuided:!exam,allowOmittedExplanation}):null;
  const hint=p?s.hints[p.id]??0:0;
  const active=ready&&!!p&&(!exam||!!s.deadline&&now<s.deadline)&&!s.finished;
  const submitEnabled=active&&!exam&&!visible&&canSubmit(response,p?.answer.requireExplanation,allowOmittedExplanation);

  function finish(){
    if(s.finished||finishing.current)return;
    finishing.current=true;
    const attemptIds:Record<string,string>={};
    for(const problem of problems){
      const answer=s.responses[problem.id];
      if(answer)attemptIds[problem.id]=saveAttempt({problemId:problem.id,response:answer,result:check(problem.answer,answer,{allowGuided:false}),timestamp:Date.now(),mode:'exam'});
    }
    setS(old=>({...old,finished:true,attemptIds}));
  }
  useEffect(()=>{
    if(exam&&s.deadline&&now>=s.deadline&&!s.finished)finish();
  },[now,s.deadline,s.finished,exam]);

  function edit(patch:Partial<Response>){
    if(!p||!active||visible)return;
    if(exam&&s.deadline&&Date.now()>=s.deadline){finish();return;}
    setS(old=>({...old,responses:{...old.responses,[p.id]:{
      ...(old.responses[p.id]??{verdict:'OK' as const,stdout:'',explanation:''}),
      ...(patch.verdict&&patch.verdict!==old.responses[p.id]?.verdict?{ubLine:undefined,errorLine:undefined,reasonId:undefined,explanation:''}:{}),
      ...patch,
    }},submitted:old.submitted.filter(id=>id!==p.id),skipped:old.skipped.filter(id=>id!==p.id)}));
  }
  function submit(){
    if(!p||!response||!submitEnabled)return;
    const attemptId=saveAttempt({problemId:p.id,response,result:check(p.answer,response,{allowOmittedExplanation}),timestamp:Date.now(),mode:'training'});
    setS(old=>({...old,submitted:[...old.submitted,p.id],attemptIds:{...old.attemptIds,[p.id]:attemptId},skipped:old.skipped.filter(id=>id!==p.id),reviews:Object.fromEntries(Object.entries(old.reviews).filter(([id])=>id!==p.id))}));
  }
  function advance(){
    if(!adaptive||!active||!s.adaptive||!p||!currentGroup)return;
    const random=Math.random();
    setS(old=>{
      if(!old.adaptive||old.adaptive.currentId!==s.adaptive?.currentId||old.index!==s.index||completedCount(old.adaptive)!==completedCount(s.adaptive!))return old;
      const skipped=old.submitted.includes(p.id)?old.skipped:[...new Set([...old.skipped,p.id])];
      // A multipart task is one adaptive draw. Finish or explicitly skip every part before drawing another.
      const unresolved=currentGroup.parts.map((q,i)=>({q,i})).filter(({q})=>!old.submitted.includes(q.id)&&!skipped.includes(q.id));
      if(unresolved.length){
        const nextPart=unresolved.find(({i})=>i>localPartIndex)??unresolved[0];
        return {...old,index:nextPart.i,skipped};
      }
      const statuses=currentGroup.parts.map(q=>taskStatus(q,old.responses[q.id],old.submitted.includes(q.id),skipped.includes(q.id),false,false,old.reviews[q.id],allowOmittedExplanation));
      const outcome=outcomeFor(aggregateStatus(statuses));
      const next=advanceAdaptive(old.adaptive,candidates,outcome,random,{unique:adaptiveLimit!==undefined,learn:adaptiveLearn});
      return {...initial(),adaptive:next,finished:adaptiveLimit!==undefined&&completedCount(next)>=adaptiveLimit};
    });
  }
  function go(index:number){
    setS(old=>({...old,index:Math.max(0,Math.min(index,problems.length-1))}));
  }
  function goPart(q:Problem){
    if(adaptive&&currentGroup){
      const index=currentGroup.parts.findIndex(part=>part.id===q.id);
      if(index>=0)go(index);
    }else{
      const index=indices.get(q.id);
      if(index!==undefined)go(index);
    }
  }
  function skip(){
    if(!p||!active||visible)return;
    setS(old=>({...old,skipped:[...new Set([...old.skipped,p.id])],index:nextIndex(old.index,problems.length)}));
  }
  function reset(){
    finishing.current=false;setS(initial());
  }
  useEffect(()=>{
    function keydown(e:KeyboardEvent){
      if(e.defaultPrevented||!ready||!p||e.repeat||e.isComposing)return;
      const target=e.target;
      const editable=target instanceof HTMLElement&&(target.isContentEditable||!!target.closest('input, textarea, select'));
      if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&submitEnabled&&!e.altKey){
        e.preventDefault();submit();return;
      }
      if(editable||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        if(adaptive){
          // Only the current group is retained; left may revisit a part of that group.
          // Right never silently skips an unanswered part.
          if(e.key==='ArrowLeft'&&localPartIndex>0){e.preventDefault();go(localPartIndex-1);}
          if(e.key==='ArrowRight'&&active&&visible){e.preventDefault();advance();}
        }else if(!exam||s.deadline||s.finished){
          const next=s.index+(e.key==='ArrowRight'?1:-1);
          e.preventDefault();
          if(next>=0&&next<problems.length)go(next);
        }
        return;
      }
      if(!active||visible)return;
      const index=Number(e.key)-1;
      if(/^[1-4]$/.test(e.key)){e.preventDefault();edit({verdict:verdicts[index]});}
    }
    window.addEventListener('keydown',keydown);
    return()=>window.removeEventListener('keydown',keydown);
  });

  if(!problems.length)return <p className="panel">В этом разделе пока нет задач.</p>;
  if(!ready)return <p>Загрузка…</p>;
  if(adaptive&&s.finished&&s.adaptive)return <section className="panel" aria-label="Результат тренировки"><h2>Тренировка завершена</h2><p>Пройдено: {completedCount(s.adaptive)} из {adaptiveLimit}</p><div className="adaptive-summary"><span>Верно: {s.adaptive.counts.correct}</span><span>Ошибки: {s.adaptive.counts.incorrect}</span><span>Без самооценки: {s.adaptive.counts.review}</span><span>Пропущено: {s.adaptive.counts.skipped}</span></div><p>Результаты сохранены в разделе «Прогресс».</p></section>;
  if(exam&&!s.deadline&&!s.finished)return <section className="panel">
    <h2>Режим контрольной</h2>
    <p>{exam.duration} минут · {groups.length} задач · максимум {exam.problems.reduce((sum,q)=>sum+q.points,0).toLocaleString('ru-RU',{maximumFractionDigits:4})} баллов. Ответы и разбор после сдачи.</p>
    <p className="review-note">Баллы тренировочные; развёрнутые ответы оцениваются самостоятельно. Таймер не останавливается при закрытии страницы.</p>
    <button onClick={()=>{finishing.current=false;setNow(Date.now());setS({...initial(),deadline:Date.now()+exam.duration*60000});}}>Начать</button>
  </section>;

  const displayedPrompt=problemPrompt(p,!!exam&&!customExam||archiveReview);
  const statuses=problems.map(q=>taskStatus(q,s.responses[q.id],s.submitted.includes(q.id),s.skipped.includes(q.id),!!exam,s.finished,s.reviews[q.id],allowOmittedExplanation));
  const groupStatuses=groups.map(g=>aggregateStatus(g.parts.map(q=>statuses[indices.get(q.id)!])));
  const completed=groups.filter(g=>g.parts.every(q=>{
    const v=statuses[indices.get(q.id)!];
    return exam&&!s.finished?v==='saved':v==='correct'||v==='incorrect'||v==='review';
  })).length;
  const hasUnresolvedOtherPart=currentGroup?.parts.some(q=>q.id!==p.id&&!s.submitted.includes(q.id)&&!s.skipped.includes(q.id));
  const multipart=!!p.group;
  const remaining=Math.max(0,Math.ceil(((s.deadline??0)-now)/1000));
  const time=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
  return <section className="trainer">
    {adaptive&&s.adaptive&&<div className="adaptive-summary" aria-label="Прогресс адаптивной тренировки"><span>Пройдено: <strong data-testid="adaptive-completed">{completedCount(s.adaptive)}</strong></span><span>Верно: <strong>{s.adaptive.counts.correct}</strong></span><span>Ошибки: <strong>{s.adaptive.counts.incorrect}</strong></span><span>Без самооценки: <strong>{s.adaptive.counts.review}</strong></span><span>Пропущено: <strong>{s.adaptive.counts.skipped}</strong></span></div>}
    {archiveReview&&<p className="review-note">Режим разбора · без таймера · проверка после каждой задачи</p>}
    {exam&&s.finished&&<ExamResults exam={exam} problems={problems} responses={s.responses} reviews={s.reviews} onNavigate={go}/>}
    <div className="trainer-heading">
      <div><p className="eyebrow">{adaptive&&s.adaptive?'ЗАДАЧА '+(completedCount(s.adaptive)+1)+(adaptiveLimit!==undefined?' / '+adaptiveLimit:''):'ЗАДАЧА '+(groupIndex+1)+' / '+groups.length}</p>
        <h2>{(exam&&!s.finished||adaptive&&!visible)?'Исходный код':p.title}</h2>
        {(!exam||s.finished)&&(!(hideTopic||adaptive)||visible)&&<small data-testid="problem-topic" className="review-note">{topics[p.topic as keyof typeof topics]??p.topic}</small>}
      </div>
      {exam&&!s.finished?<strong className="timer" aria-label="Оставшееся время">{time}</strong>
        :<span className="difficulty" aria-label={'Сложность '+p.difficulty+' из 5'}>{'★'.repeat(p.difficulty)}{'☆'.repeat(5-p.difficulty)}</span>}
    </div>
    {!adaptive&&<>
    <div className="progress-track" role="progressbar" aria-label="Прогресс" aria-valuenow={completed} aria-valuemax={groups.length} aria-valuemin={0}>
      <div style={{width:100*completed/groups.length+'%'}}/>
    </div>
    <nav className="task-nav" aria-label="Навигация по задачам">
      {groups.map((g,i)=><button type="button" key={g.id}
        className={'task-number status-'+groupStatuses[i]+(i===groupIndex?' current':'')}
        aria-current={i===groupIndex?'step':undefined}
        aria-label={'Задача '+(i+1)+': '+statusLabels[groupStatuses[i]]}
        title={statusLabels[groupStatuses[i]]} onClick={()=>goPart(g.parts[0])}>
        {i+1}<span aria-hidden="true" className="status-dot"/>
      </button>)}
    </nav>
    <div className="status-legend">
      {(exam&&!s.finished?['untouched','draft','saved','skipped']:['untouched','draft','correct','incorrect','review','skipped']).map(v=>
        <span key={v} className={'status-'+v}><i className="status-dot"/>{statusLabels[v as TaskStatus]}</span>)}
    </div>
    </>}
    {multipart&&<section className="part-panel panel" aria-label="Подпункты задачи">
      <div className="part-heading"><strong>Подпункт {p.group!.number} / {p.group!.total}</strong>
        <span className="review-note">{currentGroup!.parts.length<p.group!.total?'Повторение выбранных подпунктов':'Ответы независимы'}</span>
      </div>
      {currentGroup!.parts.length>1&&<nav className="part-nav" aria-label="Навигация по подпунктам">
        {currentGroup!.parts.map(q=>{
          const status=statuses[indices.get(q.id)!];
          return <button type="button" key={q.id} className={'part-button status-'+status+(q.id===p.id?' current':'')}
            aria-current={q.id===p.id?'step':undefined} aria-label={'Подпункт '+q.group!.number+': '+statusLabels[status]} onClick={()=>goPart(q)}>
            {q.group!.number}<span className="status-dot" aria-hidden="true"/>
          </button>;
        })}
      </nav>}
      {p.group!.change?<p className="part-change"><strong>{p.group!.from?'Изменение к подпункту '+p.group!.from+':':'Изменение исходного кода:'}</strong> {p.group!.change}</p>:<p className="part-change">{p.group!.from?'Программа из подпункта '+p.group!.from+'.':'Исходная версия программы.'}</p>}
    </section>}
    {displayedPrompt&&<p data-testid="problem-prompt" className="panel" style={{whiteSpace:"pre-wrap"}}>{displayedPrompt}</p>}
    <div className="workspace">
      <CodeViewer lines={highlighted[problemIndex]??[]} standard={p.standard}
        changed={p.group?.changedLines}
        selectable={active&&!visible&&!!response&&response.verdict!=='OK'}
        selected={line}
        onSelect={n=>edit(response?.verdict==='UB'?{ubLine:n}:{errorLine:n})}
        accepted={visible&&p.answer.verdict!=='OK'?p.answer.lines:undefined}
        errorVerdict={response?.verdict==='OK'?undefined:response?.verdict}/>
      <article className="panel answer-panel">
        <h2>Как отработает программа?</h2>
        <fieldset disabled={visible||!active}>
          <legend className="sr-only">Классификация</legend>
          {verdicts.map((v,i)=><label className={'verdict-option'+(response?.verdict===v?' selected-verdict':'')} key={v}>
            <input type="radio" name="verdict" checked={response?.verdict===v} onChange={()=>edit({verdict:v})}/>
            <strong>{v}</strong><span>{labels[v]}</span><kbd>{i+1}</kbd>
          </label>)}
          {response?.verdict==='OK'&&<div className="answer-field"><label htmlFor="answer-stdout">Вывод программы</label>
            <textarea id="answer-stdout" className="stdout" spellCheck={false} value={response.stdout} onChange={e=>edit({stdout:e.target.value})} placeholder="Пустое поле = пустой вывод"/>
          </div>}
          {response?.verdict==='OK'&&p.answer.requireExplanation&&<div className="answer-field"><label htmlFor="answer-explanation">Обоснование</label>{allowOmittedExplanation&&<small>Необязательно</small>}<textarea id="answer-explanation" value={response.explanation} onChange={e=>edit({explanation:e.target.value})}/></div>}
          {response&&response.verdict!=='OK'&&<>
            <div className="answer-field">Строка ошибки ({response.verdict}) <small>(необязательно)</small>
              <p className="line-selection">{line?'Строка '+line:'Не выбрана'}
                {line&&!visible&&<button type="button" className="secondary small-button" onClick={()=>edit({ubLine:undefined,errorLine:undefined})}>Сбросить</button>}
              </p>
            </div>
            {!exam&&!p.answer.requireExplanation&&<div className="answer-field">
              <label htmlFor="reason-mode">Способ ответа</label>
              <select id="reason-mode" className="reason-select" value={response.reasonMode??'free'} onChange={e=>edit({reasonMode:e.target.value==='guided'?'guided':'free',reasonId:undefined})}>
                <option value="free">Свободное обоснование</option>
                <option value="guided">Выбрать причину (тренировка)</option>
              </select>
            </div>}
            {!exam&&!p.answer.requireExplanation&&response.reasonMode==='guided'?<label className="answer-field">Причина {response.verdict}
              <select className="reason-select" value={response.reasonId??''} onChange={e=>edit({reasonId:e.target.value||undefined})}>
                <option value="">{allowOmittedExplanation?'Не указывать причину':'Выбери причину'}</option>
                {reasonsFor(response.verdict).map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
              <small>Если подходящей причины нет, переключись на свободное обоснование.</small>
            </label>:<div className="answer-field"><label htmlFor="answer-explanation">Обоснование</label>{allowOmittedExplanation&&<small>Необязательно — можно сразу проверить ответ.</small>}
              <textarea id="answer-explanation" value={response.explanation} onChange={e=>edit({explanation:e.target.value})} placeholder={response.verdict==='UB'?'Почему поведение неопределённое?':response.verdict==='CE'?'Почему программа не компилируется?':'Почему программа аварийно завершается?'}/>
            </div>}
          </>}
        </fieldset>
        {!exam&&!visible&&<>
          <button type="button" className="submit-button" disabled={!submitEnabled} onClick={submit}>Проверить <kbd>Ctrl+Enter</kbd></button>
          <div className="hint-area">
            <button type="button" className="secondary" disabled={hint>=p.hints.length}
              onClick={()=>setS(old=>({...old,hints:{...old.hints,[p.id]:Math.min(hint+1,p.hints.length)}}))}>Подсказка ({hint}/{p.hints.length})</button>
            {p.hints.slice(0,hint).map((h,i)=><div className="hint-box" key={i}><strong>Подсказка {i+1}</strong><p>{h}</p></div>)}
          </div>
        </>}
        {visible&&<AnswerFeedback problem={p} response={response} result={result}
          review={s.reviews[p.id]} reviewTracked={!!s.attemptIds[p.id]} onReview={value=>{const id=s.attemptIds[p.id];if(id)reviewAttempt(id,value);setS(old=>({...old,reviews:{...old.reviews,[p.id]:value}}));}}
          onRetry={exam||adaptive?undefined:()=>setS(old=>({...old,submitted:old.submitted.filter(id=>id!==p.id),reviews:Object.fromEntries(Object.entries(old.reviews).filter(([id])=>id!==p.id))}))}/>}

      </article>
    </div>
    {adaptive?<div className="trainer-footer adaptive-footer">
      {!visible?<button className="secondary" onClick={advance}>{multipart?'Пропустить подпункт':'Пропустить'}</button>:<button aria-keyshortcuts="ArrowRight" title="Стрелка вправо" onClick={advance}>{hasUnresolvedOtherPart?'Следующий подпункт →':'Следующая задача →'}</button>}
    </div>:<div className="trainer-footer">
      <button className="secondary" aria-keyshortcuts="ArrowLeft" title="Стрелка влево" disabled={s.index===0} onClick={()=>go(s.index-1)}>← Назад</button>
      <div className="footer-actions">
        {active&&!visible&&<button className="secondary" onClick={skip}>Пропустить</button>}
        <button aria-keyshortcuts="ArrowRight" title="Стрелка вправо" disabled={s.index===problems.length-1} onClick={()=>go(s.index+1)}>Далее →</button>
        {exam&&!s.finished&&<button onClick={()=>{if(window.confirm('Завершить контрольную?'))finish();}}>Сдать</button>}
        {exam&&s.finished&&<button onClick={()=>{if(window.confirm('Начать новый вариант? Текущий результат будет сброшен.'))reset();}}>Начать заново</button>}
        {archiveReview&&<button className="secondary" onClick={()=>{if(window.confirm('Сбросить текущий разбор?'))reset();}}>Начать разбор заново</button>}
      </div>
    </div>
    }
    {(!adaptive||visible)&&<p className="review-note keyboard-note">{adaptive?(multipart?'← — предыдущий подпункт; → — следующий подпункт или задача после проверки.':'→ — следующая задача после проверки.'):'← / → — переход между задачами и подпунктами.'} В полях ввода стрелки работают как обычно.</p>}
    {exam&&s.finished&&<p>Верных классификаций: {problems.filter(q=>{const r=s.responses[q.id];return !!r&&check(q.answer,r,{allowGuided:false}).verdictCorrect;}).length}/{problems.length}. Свободные обоснования оцениваются самостоятельно.</p>}
  </section>;
}
