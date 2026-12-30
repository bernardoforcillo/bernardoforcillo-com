import type { ComponentType } from 'react';
import { AmaroDemo } from './amaro-demo';
import { WardDemo } from './ward-demo';

/** What a project does, to try on the page. */
export const PROJECT_DEMOS: Record<string, ComponentType | undefined> = {
  ward: WardDemo,
  amaro: AmaroDemo,
};
