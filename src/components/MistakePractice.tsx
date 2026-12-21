import {useEffect,useState} from 'react';
import Trainer from './Trainer';
import {groupProblems} from '../engine/multipart';
import {mistakeIds} from '../engine/progress';
import {loadAttempts} from '../engine/storage';
import type {Problem} from '../engine/types';
import type {HighlightedCode} from '../engine/highlight';
interface Props{problems:Problem[];highlighted:HighlightedCode[];base:string}
export default function MistakePractice({problems,highlighted,base}:Props){
 const [ids,setIds]=useState<string[]|null>(null);
 const [round,setRound]=useState(0);
 function refresh(){
  setIds(mistakeIds(loadAttempts(),new Set(problems.map(p=>p.id))));
  setRound(n=>n+1);
 }
 useEffect(()=>{setIds(mistakeIds(loadAttempts(),new Set(problems.map(p=>p.id))));},[problems]);
 if(ids===null)return <p>Загрузка…</p>;
 const selected=ids.map(id=>problems.find(p=>p.id===id)).filter((p):p is Problem=>!!p);
 const indices=groupProblems(selected).flatMap(g=>g.parts.map(p=>problems.findIndex(q=>q.id===p.id)));
 if(!indices.length)return <section className="panel"><h2>Нет задач для повторения</h2><p>Все известные ошибки закрыты.</p><a className="mode-link" href={base+'/statistics/'}>Вернуться к прогрессу →</a></section>;
 const sessionKey='mistakes:'+ids.join(',');
 return <section><div className="toolbar"><p>Заданий и подпунктов для повторения: {indices.length}. Список фиксируется на время текущего разбора.</p><button className="secondary" onClick={refresh}>Обновить список ошибок</button></div><Trainer key={sessionKey+':'+round} problems={indices.map(i=>problems[i])} highlighted={indices.map(i=>highlighted[i])} sessionKey={sessionKey} hideTopic={true}/><p><a className="mode-link" href={base+'/statistics/'}>Вернуться к прогрессу →</a></p></section>;
}
