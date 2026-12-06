import {useEffect,useState} from 'react';
import {loadAttempts,type Attempt} from '../engine/storage';
export default function Statistics(){const [a,setA]=useState<Attempt[]>([]);useEffect(()=>setA(loadAttempts()),[]);return <section className="panel"><p>Попыток: {a.length}</p><p>Верных классификаций: {a.filter(x=>x.result.verdictCorrect).length}</p><p>Полностью автоматически проверенных верных ответов: {a.filter(x=>x.result.verdictCorrect&&x.result.detailsCorrect===true).length}</p><p>Прогресс хранится в этом браузере.</p></section>}
