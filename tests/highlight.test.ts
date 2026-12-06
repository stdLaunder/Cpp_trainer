import { describe,it,expect } from 'vitest';
import { highlight } from '../src/engine/highlight';
describe('C++ highlighting',()=>{
 it('preserves line numbers, blanks and indentation',async()=>{
   const code='int main() {\n\n    return 0;\n}\n';
   const lines=await highlight(code);
   expect(lines.map(line=>line.map(t=>t.content).join('')).join('\n')).toBe(code.slice(0,-1));
   expect(lines.some(line=>line.some(t=>!!t.color))).toBe(true);
 });
});
