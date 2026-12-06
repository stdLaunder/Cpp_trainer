import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const id = z.string().regex(/^[a-z0-9-]+$/);
const error = (verdict: 'UB' | 'CE' | 'RE') => z.object({ verdict: z.literal(verdict), reason: z.string().min(1) });
const problems = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/problems' }),
 schema: z.object({ id, title: z.string(), topic: id, tags: z.array(z.string()).default([]), difficulty: z.number().int().min(1).max(5), standard: z.enum(['cpp17','cpp20','cpp23']), code: z.string().min(1), answer: z.discriminatedUnion('verdict',[z.object({verdict:z.literal('OK'),stdout:z.string()}),error('UB'),error('CE'),error('RE')]), hints:z.array(z.string()).default([]), explanation:z.string().min(1) })
});
const exams = defineCollection({
 loader: glob({ pattern: '**/*.yaml', base: './src/data/exams' }),
 schema: z.object({ id, title:z.string(), year:z.number().int(), variant:z.number().int().positive(), duration:z.number().int().positive(), problems:z.array(z.object({id,points:z.number().positive()})).min(1) })
});
export const collections = { problems, exams };
