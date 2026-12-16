import { EditorialList } from '@monorepo/components';
import { PRACTICE } from '../data';

export const PracticeSection = () => (
  <EditorialList
    label='Practice'
    heading='From first question to working system.'
    description='Research, product thinking, and deep engineering in one practice — from infrastructure to the interface people touch.'
    items={PRACTICE}
  />
);
