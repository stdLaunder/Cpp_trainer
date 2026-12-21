import {useEffect,useMemo,useState} from 'react';
import Trainer from './Trainer';
import {groupCount} from '../engine/multipart';
import {topics} from '../engine/topics';
import {loadAttempts,type Attempt} from '../engine/storage';
import {applyExplanation,configError,createCustomSession,customExam,defaultConfig,eligibleProblems,type TrainingConfig,type CustomSession,type Difficulty,type Selection} from '../engine/builder';
import type {Problem} from '../engine/types';
import type {HighlightedCode} from '../engine/highlight';

const key='cpp-trainer:v1:builder';
interface Props{problems:Problem[];highlighted:HighlightedCode[];base:string}
const choices=Object.entries(topics);
const counts=[5,10,15,20,30];
export default function TrainingBuilder({problems,highlighted,base}:Props){
 const [config,setConfig]=useState<TrainingConfig>(()=>defaultConfig(choices.map(([id])=>id)));
 const [session,setSession]=useState<CustomSession|null>(null);
 const [attempts,setAttempts]=useState<Attempt[]|null>(null);
 const [notice,setNotice]=useState('');
 const indices=useMemo(()=>new Map(problems.map((p,i)=>[p.id,i])),[problems]);
 useEffect(()=>{
  setAttempts(loadAttempts());
  try{
   const saved=JSON.parse(localStorage.getItem(key)??'null');
   if(saved?.config)setConfig(saved.config);
   if(saved?.session){
    const s=saved.session as CustomSession;
    if(s.ids.length&&s.ids.every(id=>indices.has(id)))setSession(s);
    else setNotice('Банк задач изменился. Создайте новую тренировку.');
   }
  }catch{}
 },[indices]);
 useEffect(()=>{
  if(attempts!==null)try{localStorage.setItem(key,JSON.stringify({config,session}));}catch{}
 },[config,session,attempts]);
 const pool=eligibleProblems(problems,config,attempts??[]);
 const available=groupCount(pool);
 const error=configError(config,available);
 function change(patch:Partial<TrainingConfig>){
  setConfig(old=>{
   const next={...old,...patch};
   if(next.count==='infinite'&&(next.format==='exam'||next.selection==='mistakes'))next.count=Math.min(10,groupCount(eligibleProblems(problems,next,attempts??[])))||1;
   return next;
  });
 }
 function start(){
  const current=loadAttempts();setAttempts(current);
  const id=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const next=createCustomSession(problems,config,current,id,Math.random);
  if(next){setSession(next);setNotice('');}
 }
 function exit(){
  if(!window.confirm('Завершить текущую сессию и вернуться к настройкам? Уже проверенные ответы останутся в прогрессе.'))return;
  try{localStorage.removeItem('cpp-trainer:v1:session:custom:'+session?.id);}catch{}
  setSession(null);setAttempts(loadAttempts());setNotice('');
 }
 if(attempts===null)return <p>Загрузка…</p>;
 if(session){
  const chosen=session.ids.map(id=>indices.get(id)!);
  const selected=chosen.map(i=>applyExplanation(problems[i],session.config.requireExplanation));
  const exam=session.config.format==='exam'?customExam(session,selected):undefined;
  const limit=session.config.count==='infinite'?undefined:session.config.count;
  return <section><div className="toolbar"><p>{exam?'Пробная контрольная':session.config.selection==='adaptive'?'Адаптивная тренировка':session.config.selection==='mistakes'?'Работа над ошибками':'Случайная тренировка'} · {limit===undefined?'без ограничения':limit+' задач'}</p><button className="secondary" onClick={exit}>К настройкам</button></div>
   <Trainer key={session.id} problems={selected} highlighted={chosen.map(i=>highlighted[i])} sessionKey={'custom:'+session.id} exam={exam} customExam={!!exam} requireExplanation={session.config.requireExplanation} adaptive={!exam} adaptiveLimit={limit} adaptiveLearn={session.config.selection==='adaptive'} initialWeakness={session.weakness} hideTopic={true}/>
   <p><a className="mode-link" href={base+'/statistics/'}>Посмотреть прогресс →</a></p>
  </section>;
 }
 return <form className="builder panel" onSubmit={e=>{e.preventDefault();if(!error)start();}}>
  {notice&&<p role="status">{notice}</p>}
  <fieldset><legend>Темы</legend><div className="builder-actions"><button type="button" className="secondary" onClick={()=>change({topics:choices.map(([id])=>id)})}>Все темы</button><button type="button" className="secondary" onClick={()=>change({topics:[]})}>Снять все</button></div>
   <div className="builder-topics">{choices.map(([id,label])=><label key={id}><input type="checkbox" checked={config.topics.includes(id)} onChange={e=>change({topics:e.target.checked?[...config.topics,id]:config.topics.filter(t=>t!==id)})}/><span>{label}</span><small>{groupCount(problems.filter(p=>p.topic===id))}</small></label>)}</div>
  </fieldset>
  <div className="builder-fields">
   <div className="builder-field"><label htmlFor="builder-difficulty">Сложность</label><select id="builder-difficulty" value={config.difficulty} onChange={e=>change({difficulty:e.target.value as Difficulty})}><option value="all">Любая</option><option value="easy">1–2 звезды</option><option value="medium">3 звезды</option><option value="hard">4–5 звёзд</option></select></div>
   <div className="builder-field"><label htmlFor="builder-selection">Подбор задач</label><select id="builder-selection" value={config.selection} onChange={e=>change({selection:e.target.value as Selection})}><option value="random">Случайный</option><option value="adaptive">Адаптивный (по слабым темам)</option><option value="mistakes">Только незакрытые ошибки</option></select></div>
   <div className="builder-field"><label htmlFor="builder-format">Режим</label><select id="builder-format" value={config.format} onChange={e=>change({format:e.target.value as TrainingConfig['format']})}><option value="practice">Тренировка</option><option value="exam">Пробная контрольная</option></select></div>
   <div className="builder-field"><label htmlFor="builder-count">Количество задач</label><input id="builder-count" type="number" min={1} max={Math.max(1,available)} step={1} disabled={config.count==='infinite'} value={config.count==='infinite'?'':config.count} onChange={e=>change({count:e.target.valueAsNumber||0})}/></div>
  </div>
  <div className="builder-actions">{counts.map(n=><button type="button" key={n} className="secondary" aria-pressed={config.count===n} disabled={n>available} onClick={()=>change({count:n})}>{n}</button>)}<button type="button" className="secondary" disabled={!available} onClick={()=>change({count:available})}>Все доступные</button>{config.format==='practice'&&config.selection!=='mistakes'&&<button type="button" className="secondary" aria-pressed={config.count==='infinite'} onClick={()=>change({count:'infinite'})}>∞ Без ограничения</button>}</div>
  {config.format==='exam'&&<div className="builder-duration"><label htmlFor="builder-duration">Время, минут</label><input id="builder-duration" type="number" min={1} max={180} step={1} value={config.duration} onChange={e=>change({duration:e.target.valueAsNumber||0})}/></div>}
  <label className="builder-check"><input type="checkbox" checked={config.requireExplanation} onChange={e=>change({requireExplanation:e.target.checked})}/> Всегда требовать развёрнутое обоснование</label>
  <p className="review-note">{config.format==='exam'?'Набор фиксируется до начала, ответы проверяются после сдачи. Каждая задача стоит 1 тренировочный балл, распределяемый между её подпунктами.':config.selection==='adaptive'?'Приоритеты берутся из истории и меняются после каждого ответа.':config.selection==='mistakes'?'Выбираются только задачи с незакрытой ошибкой на момент старта.':'Случайный порядок. В конечной тренировке задачи не повторяются.'}</p>
  <div className="builder-start"><strong data-testid="builder-available">Доступно задач: {available}</strong>{error&&<span role="status" className="score-incorrect">{error}</span>}<button type="submit" disabled={!!error}>Создать тренировку →</button></div>
 </form>;
}
