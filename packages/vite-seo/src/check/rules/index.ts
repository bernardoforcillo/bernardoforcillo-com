/** Every rule of `vite-seo check`. */
import type { Rule } from '../types';
import { headRules } from './head';
import { indexingRules } from './indexing';
import { linkRules } from './links';

export const RULES: Rule[] = [...headRules, ...indexingRules, ...linkRules];
