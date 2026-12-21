import type {Problem,Response,Result} from '../engine/types';
import {acceptedOutputs} from '../engine/checker';
import {reasonLabel} from '../engine/reasons';
interface Props {problem:Problem;response?:Response;result:Result|null;review?:boolean;reviewTracked?:boolean;onReview:(value:boolean)=>void;onRetry?:()=>void}
function CheckRow({label,value}:{label:string;value:boolean|null|undefined}){
 return <li className={value===true?'check-good':value===false?'check-bad':'check-neutral'}><span>{label}</span><strong>{value===true?'Верно':value===false?'Неверно':'Не проверено'}</strong></li>;
}
export default function AnswerFeedback({problem,response,result,review,reviewTracked,onReview,onRetry}:Props){
 const answer=problem.answer;
 const manual=!result?.explanationOmitted&&result?.verdictCorrect===true&&(answer.verdict==='OK'?!!answer.requireExplanation&&result.outputCorrect===true:result.reasonCorrect==null);
 const canReview=!!(response?.explanation.trim()||(response?.reasonMode==='guided'&&response.reasonId));
 const reviewedCorrect=result?.detailsCorrect===null&&canReview?review:undefined;
 const heading=!response?'Нет ответа':!result?.verdictCorrect?'Неверная классификация':result.detailsCorrect===false?'Есть ошибки в деталях':result.detailsCorrect===null?(!canReview?'Обоснование не предоставлено':reviewedCorrect===true?'Верно (самопроверка)':reviewedCorrect===false?'Нужно повторить':'Требуется самопроверка'):'Верно';
 return <div className={'feedback '+(!result?.verdictCorrect||result.detailsCorrect===false||reviewedCorrect===false||(result.detailsCorrect===null&&!canReview)?'feedback-bad':result.detailsCorrect===null&&reviewedCorrect!==true?'feedback-review':'feedback-good')}>
  <h3 role="status">{heading}</h3>
  {result&&<ul className="check-list">
    <CheckRow label="Классификация" value={result.verdictCorrect}/>
    {result.verdictCorrect&&answer.verdict==='OK'&&<CheckRow label="Вывод" value={result.outputCorrect}/>}
    {result.verdictCorrect&&answer.verdict!=='OK'&&<>
      <CheckRow label={'Строка '+answer.verdict} value={result.lineCorrect}/>
      <CheckRow label={'Причина '+answer.verdict} value={result.reasonCorrect}/>
    </>}
  </ul>}
  <p>Ответ: <strong>{answer.verdict}</strong>{answer.verdict!=='OK'&&answer.acceptedVerdicts?.length? ' (по архивным критериям также '+answer.acceptedVerdicts.join(', ')+')':''}</p>
  {answer.verdict==='OK'&&acceptedOutputs(answer).map((out,i)=><div key={i}>
    {acceptedOutputs(answer).length>1&&<small>Допустимый вывод {i+1}</small>}
    <pre>{out===''?'(пустой вывод)':out}</pre>
  </div>)}
  {answer.verdict!=='OK'&&<>
    {answer.lines?.length&&<p>Допустимые строки: <strong>{answer.lines.join(', ')}</strong></p>}
    <p>Причина: <strong>{[answer.reason,...(answer.reasonAliases??[])].map(id=>reasonLabel(id,answer.verdict)).join(' / ')}</strong></p>
  </>}
  <p className="explanation">{problem.explanation}</p>
  {result?.explanationOmitted&&<p className="review-note">Обоснование пропущено. Оценены только вердикт и указанные детали.</p>}
  {manual&&!canReview&&result?.detailsCorrect!==null&&<p className="review-note">Обоснование не предоставлено.</p>}
  {manual&&canReview&&<section className="manual-review">
    <strong>Самопроверка обоснования</strong>
    <p>Сравни свой ответ с разбором. Свободный текст не оценивается автоматически.</p>
    <div className="review-actions">
      <button className="secondary" aria-pressed={review===true} onClick={()=>onReview(true)}>Обоснование верно</button>
      <button className="secondary" aria-pressed={review===false} onClick={()=>onReview(false)}>Нужно повторить</button>
    </div>
    {review!==undefined&&<p className="review-note">Самооценка: {review?'верно':'нужно повторить'}. {reviewTracked&&result?.detailsCorrect===null?'Самооценка учтена в прогрессе.':'Автоматический результат не изменён.'}</p>}
  </section>}
  {onRetry&&<button className="secondary" onClick={onRetry}>Повторить</button>}
 </div>;
}
