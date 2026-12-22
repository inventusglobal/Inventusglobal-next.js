'use client';

import { useRef, useState, type FormEvent } from 'react';
import { consentText } from '@/lib/agency-intake';

export default function GrowthAuditPage() {
  const eventId = useRef<string | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'saved' | 'error'>('idle');
  const [reference, setReference] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    eventId.current ??= crypto.randomUUID();
    const params = new URLSearchParams(window.location.search);
    const source = Object.fromEntries(params.entries());
    setState('sending');
    try {
      const res = await fetch('/api/agency/inquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: eventId.current, name: data.get('name'), email: data.get('email'),
          company: data.get('company'), service: data.get('service'), market: data.get('market'),
          message: data.get('message'), consent: data.get('consent') === 'on',
          website: data.get('website'), source
        })
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error('save_failed');
      setReference(result.reference);
      setState('saved');
    } catch {
      setState('error');
    }
  }
  return (
    <section style={{ maxWidth: 680, margin: '3rem auto', padding: '0 1rem' }}>
      <h1>Request a growth audit</h1>
      <p>Tell us about your business and the market you want to reach.</p>
      {state === 'saved' ? <p role="status">Your request was saved. Reference {reference}.</p> :
        <form onSubmit={submit} style={{ display: 'grid', gap: '1rem' }}>
          <label>Name <input name="name" required maxLength={120} /></label>
          <label>Work email <input name="email" type="email" required maxLength={254} /></label>
          <label>Company <input name="company" required maxLength={160} /></label>
          <label>Service
            <select name="service" required defaultValue="">
              <option value="" disabled>Select a service</option>
              {['Google Ads', 'SEO', 'Meta Ads', 'CRO', 'Web development', 'Other'].map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Market
            <select name="market" required defaultValue="">
              <option value="" disabled>Select a market</option>
              <option value="mumbai">Mumbai / Maharashtra</option>
              <option value="pnw_us">US Pacific Northwest</option>
              <option value="lower_mainland_bc">BC Lower Mainland</option>
            </select>
          </label>
          <label>Project details <textarea name="message" maxLength={3000} /></label>
          <label hidden>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
          <label><input type="checkbox" name="consent" required /> {consentText}</label>
          {state === 'error' && <p role="alert">We could not save your request. Please try again or email info@inventusglobal.com.</p>}
          <button type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Saving…' : 'Request audit'}</button>
        </form>}
    </section>
  );
}
