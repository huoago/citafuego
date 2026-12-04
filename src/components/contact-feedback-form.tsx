'use client';

import { useActionState, useState } from 'react';
import { submitFeedback, type ContactResult } from '@/app/contacto/actions';
import { useSiteLanguage } from '@/components/site-language';
import { supportCopy } from '@/lib/public-support-copy';

function FeedbackFields({ reset }: { reset: () => void }) {
  const locale = useSiteLanguage();
  const [state, action, pending] = useActionState(submitFeedback, 'idle' as ContactResult);
  const [values, setValues] = useState({ name: '', email: '', subject: '', message: '' });

  function update(field: keyof typeof values, value: string) {
    setValues(old => ({ ...old, [field]: value }));
  }

  if (state === 'sent') return <div className="contactFeedbackSuccess">
    <p role="status" tabIndex={-1} ref={node => node?.focus()}>{supportCopy.sent[locale]}</p>
    <button type="button" className="ghostButton" onClick={reset}>{supportCopy.again[locale]}</button>
  </div>;

  return <form action={action} className="contactFeedbackForm" aria-busy={pending}>
    <div className="contactFeedbackRow">
      <label>{supportCopy.name[locale]}<input name="name" autoComplete="name" maxLength={100} value={values.name} onChange={e => update('name', e.target.value)}/></label>
      <label>{supportCopy.email[locale]}<input name="email" type="email" autoComplete="email" required maxLength={254} value={values.email} onChange={e => update('email', e.target.value)}/></label>
    </div>
    <label>{supportCopy.subject[locale]}<input name="subject" required maxLength={160} value={values.subject} onChange={e => update('subject', e.target.value)}/></label>
    <label>{supportCopy.message[locale]}<textarea name="message" rows={5} required maxLength={2000} value={values.message} onChange={e => update('message', e.target.value)}/></label>
    {state !== 'idle' && <p role="alert">{supportCopy[state][locale]}</p>}
    <button type="submit" className="ctaButton" disabled={pending}>{supportCopy[pending ? 'sending' : 'send'][locale]}</button>
  </form>;
}

export function ContactFeedbackForm() {
  const locale = useSiteLanguage();
  const [form, setForm] = useState(0);
  return <section className="contactFeedback" id="comentarios" aria-labelledby="feedback-heading" lang={locale === 'zh' ? 'zh-Hans' : locale}>
    <h2 id="feedback-heading">{supportCopy.feedback[locale]}</h2>
    <p>{supportCopy.hint[locale]}</p>
    <FeedbackFields key={form} reset={() => setForm(count => count + 1)}/>
  </section>;
}
