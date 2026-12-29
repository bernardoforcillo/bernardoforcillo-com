/** Every rule of `vite-seo check`. */
import type { Rule } from '../types';
import { headRules } from './head';

export const RULES: Rule[] = [...headRules];
