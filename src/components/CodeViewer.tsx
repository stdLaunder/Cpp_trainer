import type { HighlightedCode } from '../engine/highlight';

interface Props {
  lines: HighlightedCode;
  standard: string;
  selectable: boolean;
  selected?: number;
  onSelect: (line: number) => void;
}

export default function CodeViewer({lines,standard,selectable,selected,onSelect}:Props) {
  return <section className="code-viewer" aria-label="Исходный код">
    <div className="code-header"><strong>main.cpp</strong><span>{standard.toUpperCase().replace('CPP','C++')}</span></div>
    {selectable && <p className="code-instruction">Нажми номер строки, чтобы указать место возникновения UB.</p>}
    <div className="code-scroll">
      <div className="code-lines">
        {lines.map((tokens,i)=>{
          const n=i+1;
          return <div key={n} className={'code-line'+(selected===n?' selected-line':'')}>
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
