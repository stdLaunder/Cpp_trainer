import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { expandProblem } from './engine/multipart';
const id = z.string().regex(/^[a-z0-9-]+$/);
const error = <V extends 'UB'|'CE'|'RE'>(verdict:V) => z.object({verdict:z.literal(verdict),reason:z.string().min(1),lines:z.array(z.number().int().positive()).min(1).optional(),reasonAliases:z.array(z.string().min(1)).min(1).optional(),requireExplanation:z.boolean().optional(),acceptedVerdicts:z.array(z.enum(['UB','RE'])).min(1).optional()});
const ok = z.object({verdict:z.literal('OK'),stdout:z.string(),stdoutAlternatives:z.array(z.string()).min(1).optional(),requireExplanation:z.boolean().optional()});
const answer=z.discriminatedUnion('verdict',[ok,error('UB'),error('CE'),error('RE')]);
const prompts={prompt:z.string().optional(),trainingPrompt:z.string().min(1).optional()};
const solution={answer,hints:z.array(z.string()).default([]),explanation:z.string().min(1)};
const base={id,title:z.string(),topic:id,tags:z.array(z.string()).default([]),difficulty:z.number().int().min(1).max(5),standard:z.enum(['cpp17','cpp20','cpp23']),code:z.string().min(1),...prompts};
const part=z.object({id,...prompts,...solution,weight:z.number().finite().positive().optional(),change:z.string().min(1).optional(),from:id.optional(),code:z.string().min(1).optional(),edits:z.array(z.object({find:z.string().min(1),replace:z.string()})).min(1).optional()});
const problems = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/problems' }),
 schema: z.union([z.object({...base,...solution,parts:z.never().optional()}),z.object({...base,parts:z.array(part).min(2),answer:z.never().optional(),explanation:z.never().optional()})]).superRefine((p,ctx)=>{
  try{expandProblem(p as Parameters<typeof expandProblem>[0]);}catch(error){ctx.addIssue({code:z.ZodIssueCode.custom,message:error instanceof Error?error.message:String(error)});}
 })
});
const exams = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/exams' }),
 schema: z.object({ id, title:z.string(), year:z.number().int(), variant:z.number().int().positive(), duration:z.number().int().positive(), problems:z.array(z.object({id,points:z.number().positive()})).min(1) })
});
export const collections = { problems, exams };
