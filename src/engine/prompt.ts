import type {Problem} from './types';

// Archive wording may disclose an expected mechanism. Training is opt-in:
// never fall back to the original prompt when no neutral version was supplied.
export function problemPrompt(problem:Pick<Problem,'prompt'|'trainingPrompt'>,archive:boolean):string|undefined {
 return archive?problem.prompt:problem.trainingPrompt;
}
