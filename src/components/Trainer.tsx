import {useEffect,useState} from 'react';
import type {Problem,Response,Verdict,Exam} from '../engine/types';
import {check} from '../engine/checker';
import {saveAttempt} from '../engine/storage';
const labels:Record<Verdict,string>={OK:'Корректно',UB:'Undefined Behavior',CE:'Compilation Error',RE:'Runtime Error'};
type State={index:number;responses:Record<string,Response>;submitted:string[];finished:boolean;deadline:number|null;hints:Record<string,number>};
const initial=():State=>({index:0,responses:{},submitted:[],finished:false,deadline:null,hints:{}});
export default function Trainer({problems,sessionKey,exam}:{problems:Problem[];sessionKey:string;exam?:Exam}){
 const key='cpp-trainer:v1:session:'+sessionKey;
 const [s,setS]=useState<State>(initial);
 const [ready,setReady]=useState(false);
 const [now,setNow]=useState(0);
 useEffect(()=>{try{const raw=localStorage.getItem(key);if(raw){const stored=JSON.parse(raw) as State;if(stored.index>=0&&stored.index<problems.length)setS(stored);}}catch{}setReady(true);setNow(Date.now());},[key,problems.length]);
 useEffect(()=>{if(ready)try{localStorage.setItem(key,JSON.stringify(s));}catch{}},[s,ready,key]);
 useEffect(()=>{if(!exam||!s.deadline||s.finished)return;const tick=()=>setNow(Date.now());tick();const id=setInterval(tick,1000);return()=>clearInterval(id);},[exam,s.deadline,s.finished]);
 function finish(){if(s.finished)return;for(const p of problems){const response=s.responses[p.id];if(response)saveAttempt({problemId:p.id,response,result:check(p.answer,response),timestamp:Date.now()});}setS(old=>({...old,finished:true}));}
 useEffect(()=>{if(exam&&s.deadline&&now>=s.deadline&&!s.finished)finish();},[now,s.deadline,s.finished,exam]);
 if(!problems.length)return <p className="panel">В этом разделе пока нет задач.</p>;
 if(!ready)return <p>Загрузка…</p>;
 if(exam&&!s.deadline&&!s.finished)return <section className="panel"><p>{exam.duration} минут · {problems.length} задач. Ответы после сдачи.</p><button onClick={()=>setS({...initial(),deadline:Date.now()+exam.duration*60000})}>Начать</button></section>;
 const p=problems[s.index]??problems[0];
 const response=s.responses[p.id];
 const visible=s.finished||(!exam&&s.submitted.includes(p.id));
 const result=response&&visible?check(p.answer,response):null;
 const hint=s.hints[p.id]??0;
 function edit(patch:Partial<Response>){setS(old=>({...old,responses:{...old.responses,[p.id]:{...(old.responses[p.id] ?? {verdict:'OK' as const,stdout:'',explanation:''}),...patch}},submitted:old.submitted.filter(id=>id!==p.id)}));}
 function submit(){if(!response)return;saveAttempt({problemId:p.id,response,result:check(p.answer,response),timestamp:Date.now()});setS(old=>({...old,submitted:[...old.submitted,p.id]}));}
 return <section><div className="toolbar"><span>Задача {s.index+1} / {problems.length}</span>{exam&&s.deadline&&!s.finished&&<strong>{Math.ceil(Math.max(0,s.deadline-now)/1000/60)} мин</strong>}</div>
 <div className="toolbar">{problems.map((q,i)=><button key={q.id} className={i===s.index?'active':'secondary'} onClick={()=>setS(old=>({...old,index:i}))}>{i+1}{s.responses[q.id]?' ·':''}</button>)}</div>
 <div className="workspace"><article className="panel"><div className="toolbar"><strong>{exam&&!s.finished?'Исходный код':p.title}</strong><span>{p.standard}</span></div><pre><code>{p.code}</code></pre></article>
 <article className="panel"><h2>Как отработает программа?</h2><fieldset disabled={visible}><legend>Классификация</legend>{(Object.keys(labels) as Verdict[]).map(v=><label className="option" key={v}><input type="radio" name="verdict" checked={response?.verdict===v} onChange={()=>edit({verdict:v})}/>{v} — {labels[v]}</label>)}
 {response?.verdict==='OK'&&<label>Вывод<textarea value={response.stdout} onChange={e=>edit({stdout:e.target.value})}/></label>}
 {response?.verdict==='UB'&&<label>Причина UB<textarea value={response.explanation} onChange={e=>edit({explanation:e.target.value})}/></label>}</fieldset>
 {!exam&&!visible&&<><button disabled={!response||(response.verdict==='UB'&&!response.explanation.trim())} onClick={submit}>Проверить</button> <button className="secondary" disabled={hint>=p.hints.length} onClick={()=>setS(old=>({...old,hints:{...old.hints,[p.id]:hint+1}}))}>Подсказка</button>{p.hints.slice(0,hint).map((h,i)=><p key={i}>{h}</p>)}</>}
 {visible&&<div role="status"><h3>{!response?'Нет ответа':!result?.verdictCorrect?'Неверная классификация':result.detailsCorrect===false?'Неверный вывод':result.detailsCorrect===null?'Классификация верна; обоснование проверь самостоятельно':'Верно'}</h3><p>Ответ: {p.answer.verdict}</p>{p.answer.verdict==='OK'&&<pre>{p.answer.stdout||'(пустой вывод)'}</pre>}<p>{p.explanation}</p>{!exam&&<button className="secondary" onClick={()=>setS(old=>({...old,submitted:old.submitted.filter(id=>id!==p.id)}))}>Повторить</button>}</div>}
 </article></div>
 <div className="toolbar"><button className="secondary" disabled={s.index===0} onClick={()=>setS(old=>({...old,index:old.index-1}))}>Назад</button><button disabled={s.index===problems.length-1} onClick={()=>setS(old=>({...old,index:old.index+1}))}>Далее</button>{exam&&!s.finished&&<button onClick={()=>{if(window.confirm('Завершить контрольную?'))finish();}}>Сдать</button>}{exam&&s.finished&&<button onClick={()=>setS(initial())}>Начать заново</button>}</div>
 {exam&&s.finished&&<p>Верных классификаций: {problems.filter(q=>s.responses[q.id]?.verdict===q.answer.verdict).length}/{problems.length}. Обоснования UB оцениваются самостоятельно.</p>}</section>;
}
