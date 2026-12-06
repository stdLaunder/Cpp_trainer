import type {Response,Result} from './types';
export interface Attempt {problemId:string;response:Response;result:Result;timestamp:number}
const key='cpp-trainer:v1:attempts';
export function loadAttempts():Attempt[]{try{const data=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(data)?data:[];}catch{return [];}}
export function saveAttempt(attempt:Attempt){try{localStorage.setItem(key,JSON.stringify([...loadAttempts(),attempt]));}catch{/* storage unavailable */}}
