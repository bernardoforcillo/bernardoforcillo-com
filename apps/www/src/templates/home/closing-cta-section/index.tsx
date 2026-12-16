import { Callout } from '@monorepo/components';
import { BUTTON_PRIMARY } from '@monorepo/components';
import { CONTACT_EMAIL } from '~/lib/seo';

export const ClosingCtaSection = () => (
  <Callout
    analyticsLocation='home_cta'
    title='Let’s bring ambitious ideas into the real world.'
    description='Have a project, a question, or a difficult technical problem in mind? I’d be glad to hear about it.'
    action={
      <a href={`mailto:${CONTACT_EMAIL}`} className={BUTTON_PRIMARY}>
        Email me at {CONTACT_EMAIL}
      </a>
    }
  />
);
