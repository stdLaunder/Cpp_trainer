import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const id = z.string().regex(/^[a-z0-9-]+$/);
const error = (verdict: 'CE' | 'RE') => z.object({ verdict: z.literal(verdict), reason: z.string().min(1) });
const ub = z.object({verdict:z.literal('UB'),reason:z.string().min(1),lines:z.array(z.number().int().positive()).min(1).optional(),reasonAliases:z.array(z.string().min(1)).min(1).optional()});
const ok = z.object({verdict:z.literal('OK'),stdout:z.string(),stdoutAlternatives:z.array(z.string()).min(1).optional()});
const problems = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/problems' }),
 schema: z.object({ id, title: z.string(), topic: id, tags: z.array(z.string()).default([]), difficulty: z.number().int().min(1).max(5), standard: z.enum(['cpp17','cpp20','cpp23']), code: z.string().min(1), answer: z.discriminatedUnion('verdict',[ok,ub,error('CE'),error('RE')]), hints:z.array(z.string()).default([]), explanation:z.string().min(1) }).superRefine((p,ctx)=>{
  if(p.answer.verdict==='UB'&&p.answer.lines){
    const count=p.code.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n').length;
    if(p.answer.lines.some(n=>n>count)||new Set(p.answer.lines).size!==p.answer.lines.length)
      ctx.addIssue({code:z.ZodIssueCode.custom,path:['answer','lines'],message:'UB line numbers must be unique and inside the displayed code'});
  }
 })
});
const exams = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/exams' }),
 schema: z.object({ id, title:z.string(), year:z.number().int(), variant:z.number().int().positive(), duration:z.number().int().positive(), problems:z.array(z.object({id,points:z.number().positive()})).min(1) })
});
export const collections = { problems, exams };
