import {useEffect,useState} from 'react';
import {loadAttempts,type Attempt} from '../engine/storage';
import {progress,accuracy,errorLabels,verdicts,type ProblemMeta,type ErrorKind} from '../engine/progress';
import {topics} from '../engine/topics';
import {reasonLabel} from '../engine/reasons';
interface Props{problems:ProblemMeta[];base:string}
const percent=(n:number|null)=>n===null?'—':n+'%';
const topicLabel=(id:string)=>topics[id as keyof typeof topics]??id;
export default function Statistics({problems,base}:Props){
 const [attempts,setAttempts]=useState<Attempt[]|null>(null);
 useEffect(()=>{
  const refresh=()=>setAttempts(loadAttempts());
  refresh();window.addEventListener('storage',refresh);window.addEventListener('focus',refresh);
  return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh);};
 },[]);
 if(attempts===null)return <p>Загрузка…</p>;
 const p=progress(attempts,problems);
 const byId=new Map(problems.map(q=>[q.id,q]));
 const topicRows=Object.entries(p.perTopic).sort((a,b)=>(accuracy(a[1])??101)-(accuracy(b[1])??101));
 return <div className="progress-dashboard">
  <section className="panel" aria-label="Общая статистика">
   <h2>Общий результат</h2>
   <div className="progress-metrics">
    <div><small>Попыток</small><strong data-testid="stats-attempts">{p.overall.attempts}</strong></div>
    <div><small>Освоено заданий и подпунктов</small><strong data-testid="stats-mastered">{p.mastered}/{problems.length}</strong><span>попытки по {p.unique} разным заданиям и подпунктам</span></div>
    <div><small>Точность</small><strong data-testid="stats-accuracy">{percent(accuracy(p.overall))}</strong><span>среди оценённых попыток</span></div>
    <div><small>Серия верных</small><strong>{p.streak}</strong><span>рекорд: {p.bestStreak}</span></div>
   </div>
   <div className="progress-totals"><span className="score-correct">Верно: {p.overall.correct}</span><span className="score-incorrect">Ошибки: {p.overall.incorrect}</span><span className="score-review">Без самооценки: <strong data-testid="stats-pending">{p.overall.pending}</strong></span><span>Вердикт верен: {percent(p.overall.attempts?Math.round(100*p.overall.verdictCorrect/p.overall.attempts):null)}</span></div>
   <p className="review-note">Освоение считается по последнему ответу, точность — по всем оценённым попыткам, включая самооценку. Попытки, ожидающие самооценки, исключены из точности и прерывают серию. Пропущенное необязательное обоснование не считается ошибкой. {p.unknown>0?'Не учтено удалённых из банка попыток: '+p.unknown+'.':''}</p>
   {!p.overall.attempts&&<p>Пока нет попыток. <a className="mode-link" href={base+'/train/adaptive/'}>Начать тренировку →</a></p>}
  </section>
  <section className="panel" aria-label="Работа над ошибками">
   <div className="toolbar"><div><h2>Работа над ошибками</h2><p>Заданий и подпунктов для повторения: <strong data-testid="stats-mistakes">{p.mistakes.length}</strong></p></div>{p.mistakes.length>0&&<a className="mode-button" href={base+'/train/mistakes/'}>Повторить ошибки →</a>}</div>
   {p.mistakes.length? <details><summary>Список задач ({p.mistakes.length})</summary><ul className="mistake-list">{p.mistakes.map(id=><li key={id}>{byId.get(id)?.title} <small>{topicLabel(byId.get(id)!.topic)}</small></li>)}</ul></details>:<p className="review-note">Нет незакрытых ошибок. Задача исчезает из списка после ответа без ошибок в проверяемых деталях.</p>}
  </section>
  <section className="panel" aria-label="Статистика по темам">
   <h2>По темам</h2><p className="review-note">Слабые темы выше. Точность и покрытие банка — разные показатели.</p>
   <div className="topic-stats">{topicRows.map(([id,t])=><div key={id} className="topic-stat">
    <div className="topic-stat-title"><a className="mode-link" href={base+'/train/'+id+'/'}>{topicLabel(id)}</a><strong>{percent(accuracy(t))}</strong></div>
    <div className="topic-stat-track" role="progressbar" aria-label={'Освоено: '+topicLabel(id)} aria-valuenow={t.mastered} aria-valuemax={t.bank} aria-valuemin={0}><span style={{width:100*t.mastered/t.bank+'%'}}/></div>
    <small>Освоено {t.mastered}/{t.bank} · попыток {t.attempts} · ошибок {t.incorrect} · без самооценки {t.pending}</small>
   </div>)}</div>
  </section>
  <div className="progress-columns">
   <section className="panel"><h2>Характер ошибок</h2><p className="review-note">Одна попытка может содержать несколько ошибок в деталях.</p>
    <ul className="check-list">{(Object.keys(errorLabels) as ErrorKind[]).map(k=><li key={k}><span>{errorLabels[k]}</span><strong data-testid={'error-'+k}>{p.errors[k]}</strong></li>)}</ul>
   </section>
   <section className="panel"><h2>Матрица вердиктов</h2><p className="review-note">Строки — эталонный вердикт, столбцы — ответ. Допустимые архивные альтернативы тоже могут быть верны вне диагонали.</p>
    <div className="result-table-wrap"><table className="result-table"><thead><tr><th>Эталон / ответ</th>{verdicts.map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{verdicts.map(v=><tr key={v}><th>{v}</th>{verdicts.map(w=><td key={w} className={v===w?'matrix-diagonal':undefined}>{p.confusion[v][w]}</td>)}</tr>)}</tbody></table></div>
   </section>
  </div>
  <section className="panel"><h2>Механизмы UB, CE и RE</h2><p className="review-note">Результаты по задачам с указанной эталонной причиной; ошибка в такой задаче не обязательно означает непонимание именно этого механизма.</p>
   {p.mechanisms.length?<div className="result-table-wrap"><table className="result-table"><thead><tr><th>Причина</th><th>Попыток</th><th>Ошибок</th><th>Точность</th></tr></thead><tbody>{p.mechanisms.map(m=><tr key={m.verdict+':'+m.reason}><td>{m.verdict} · {m.verdict==='OK'?m.reason:reasonLabel(m.reason,m.verdict)}</td><td>{m.attempts}</td><td>{m.incorrect}</td><td>{percent(accuracy(m))}</td></tr>)}</tbody></table></div>:<p>Пока нет попыток по задачам с ошибочным вердиктом в эталоне.</p>}
  </section>
  <p className="review-note">Прогресс хранится только в этом браузере. Самооценки старых попыток без идентификатора не восстанавливаются задним числом.</p>
 </div>;
}
