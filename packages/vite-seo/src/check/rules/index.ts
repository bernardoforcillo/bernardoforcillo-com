/** Every rule of `vite-seo check`. */
import type { Rule } from '../types';
import { geoRules } from './geo';
import { headRules } from './head';
import { i18nRules } from './i18n';
import { indexingRules } from './indexing';
import { linkRules } from './links';
import { structuredRules } from './structured';

export const RULES: Rule[] = [
  ...headRules,
  ...indexingRules,
  ...linkRules,
  ...structuredRules,
  ...i18nRules,
  ...geoRules,
];
