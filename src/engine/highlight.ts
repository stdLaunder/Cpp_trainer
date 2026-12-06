import { codeToTokens } from 'shiki';
export interface CodeToken { content: string; color?: string }
export type HighlightedCode = CodeToken[][];

// This module is used only while generating static Astro pages.
export async function highlight(code: string): Promise<HighlightedCode> {
  const { tokens } = await codeToTokens(code.replace(/\r\n/g, '\n').replace(/\n$/, ''), {
    lang: 'cpp', theme: 'github-dark',
  });
  return tokens.map(line => line.map(({content,color}) => ({content,color})));
}
