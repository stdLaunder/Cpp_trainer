import type { HighlightedCode } from '../engine/highlight';

import type {ErrorVerdict} from '../engine/types';

interface Props {
  lines: HighlightedCode;
  standard: string;
  selectable: boolean;
  selected?: number;
  accepted?: number[];
  changed?: number[];
  errorVerdict?:ErrorVerdict;
  onSelect: (line: number) => void;
}

export default function CodeViewer({lines,standard,selectable,selected,accepted,changed,errorVerdict,onSelect}:Props) {
  return <section className="code-viewer" aria-label="Исходный код">
    <div className="code-header"><strong>main.cpp</strong><span>{standard.toUpperCase().replace('CPP','C++')}</span></div>
    {!!changed?.length&&<p className="code-instruction">Синим выделены изменённые или добавленные строки.</p>}
    {selectable && <p className="code-instruction">Нажми номер строки, чтобы указать место ошибки{errorVerdict?' ('+errorVerdict+')':''}.</p>}
    {accepted?.length ? <p className="code-instruction">Зелёным отмечены допустимые строки ошибки. Красным — ошибочно выбранная строка.</p>:null}
    <div className="code-scroll">
      <div className="code-lines">
        {lines.map((tokens,i)=>{
          const n=i+1;
          const state=accepted?.includes(n)?' accepted-line':selected===n?(accepted?.length?' wrong-line':' selected-line'):'';
          return <div key={n} className={'code-line'+(changed?.includes(n)?' modified-line':'')+state}>
            {selectable
              ? <button type="button" className="line-number" aria-label={'Строка '+n} aria-pressed={selected===n} onClick={()=>onSelect(n)}>{n}</button>
              : <span className="line-number" aria-hidden="true">{n}</span>}
            <code>{tokens.map((t,j)=><span key={j} style={{color:t.color}}>{t.content}</span>)}</code>
          </div>;
        })}
      </div>
    </div>
  </section>;
}
