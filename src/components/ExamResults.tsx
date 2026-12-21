import {scoreExam} from '../engine/scoring';
import {groupProblems} from '../engine/multipart';
import type {Exam,Problem,Response} from '../engine/types';
const fmt=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:4});
const labels={unanswered:'Нет ответа',incorrect:'Ошибка',partial:'Частично',review:'Самопроверка',correct:'Верно'};
interface Props {exam:Exam;problems:Problem[];responses:Record<string,Response>;reviews:Record<string,boolean>;onNavigate:(index:number)=>void}
export default function ExamResults({exam,problems,responses,reviews,onNavigate}:Props){
 const result=scoreExam(exam,problems,responses,reviews);
 const labelsById=new Map(groupProblems(problems).flatMap((g,i)=>g.parts.map(p=>[p.id,String(i+1)+(p.group?'.'+p.group.number:'')] as const)));
 return <section className="panel exam-results" aria-label="Результаты контрольной">
  <h2>Результаты контрольной</h2>
  <div className="score-summary">
    <div><small>Набрано</small><strong data-testid="exam-earned">{fmt(result.earned)}</strong><span>из {fmt(result.max)} баллов</span></div>
    <div><small>Ожидает самопроверки</small><strong data-testid="exam-pending">{fmt(result.pending)}</strong><span>дополнительных баллов</span></div>
    <div><small>Без ответа</small><strong>{result.unanswered}</strong><span>из {result.rows.length} заданий и подпунктов</span></div>
  </div>
  <p className="review-note">Тренировочная оценка, не официальные критерии. Вердикт — 50%, вывод или обоснование — остальные 50%; если нужны и вывод, и обоснование, по 25%. Неверная выбранная строка ошибки лишает баллов за детали, отсутствие строки не штрафуется. Самопроверка начисляет баллы только за предоставленное обоснование при верных обязательных автоматических деталях.</p>
  <div className="result-table-wrap"><table className="result-table"><thead><tr><th>Задача</th><th>Ответ</th><th>Статус</th><th>Баллы</th><th>На проверке</th></tr></thead><tbody>
   {result.rows.map((r,i)=><tr key={r.id}>
    <td><button className="secondary small-button" onClick={()=>onNavigate(i)} aria-label={'Открыть задачу '+labelsById.get(r.id)}>{labelsById.get(r.id)}</button></td>
    <td>{r.actual??'—'} / {r.expected}</td>
    <td className={'score-'+r.status}>{labels[r.status]}</td>
    <td>{fmt(r.earned)} / {fmt(r.max)}</td>
    <td>{r.pending?fmt(r.pending):'—'}</td>
   </tr>)}
  </tbody></table></div>
 </section>;
}
