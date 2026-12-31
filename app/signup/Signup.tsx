'use client';
import React, { useState, useEffect, useRef } from 'react';
import { api, Plan, Store } from '../../lib/api';

const PLANS: [Plan, string, number, string][] = [
  ['starter', 'Sprii Starter', 10000, 'Website and basic dashboard. No AI replies.'],
  ['agent', 'Agent only', 15000, 'An agent answers and sells on one channel. No website.'],
  ['pro', 'Sprii Pro', 20000, 'Website and agent on one channel.'],
];
const BILLS: [string, string, number][] = [['Monthly', '/mo', 1], ['Quarterly', '/qtr', 2.7], ['Yearly', '/yr', 10]];
const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');

function Pills({ items, value, onPick, label }: any) {
  return (
    <div className="pills" role="group" aria-label={label} style={{ '--n': items.length, '--i': value } as any}>
      <i />
      {items.map((t: string, i: number) => <button type="button" key={t} aria-pressed={i === value} onClick={() => onPick(i)}>{t}</button>)}
    </div>
  );
}
function Hold({ onDone, busy }: any) {
  const [held, setHeld] = useState(false);
  const t = useRef<any>(null);
  const start = () => { if (busy) return; clearTimeout(t.current); setHeld(true); t.current = setTimeout(() => { setHeld(false); onDone(); }, 1200); };
  const stop = () => { clearTimeout(t.current); setHeld(false); };
  useEffect(() => stop, []);
  return (
    <button type="button" className={'cta hold' + (held ? ' held' : '') + (busy ? ' busy' : '')} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) start(); }} onKeyUp={stop} onBlur={stop} onContextMenu={(e) => e.preventDefault()}>
      <span>{busy ? 'Going live' : 'Hold to go live'}</span>
    </button>
  );
}

export default function Signup() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [free, setFree] = useState<string | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [plan, setPlan] = useState(2);
  const [bill, setBill] = useState(0);
  const [channel, setChannel] = useState(0);
  const [copied, setCopied] = useState(false);

  const slug = name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 39).replace(/-+$/, '');
  const [id, , base] = PLANS[plan];
  const steps = id === 'starter' ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
  const at = steps.indexOf(step);

  useEffect(() => {
    setFree(null);
    if (slug.length < 2) return;
    let live = true;
    const t = setTimeout(() => api.checkSlug(slug).then((r) => live && setFree(r.available ? 'ok' : r.reason || 'invalid')).catch((e) => live && setError(e.message)), 400);
    return () => { live = false; clearTimeout(t); };
  }, [slug]);

  const go = (n: number) => { setError(''); setStep(n); };
  async function run(fn: () => Promise<void>) {
    setBusy(true); setError('');
    try { await fn(); } catch (e: any) { setError(e.message); }
    setBusy(false);
  }
  const submit = () => {
    if (step === 0) return run(async () => { await api.sendCode('+234' + phone); setCode(''); go(1); });
    if (step === 1) return run(async () => {
      await api.verifyCode('+234' + phone, code);
      const mine = await api.myStores();
      const s = mine.find((x) => !x.go_live_at) || mine[0];
      if (!s) return go(2);
      setStore(s); setName(s.name); setPlan(PLANS.findIndex((p) => p[0] === s.plan)); setChannel(s.channel === 'telegram' ? 1 : 0);
      go(s.go_live_at ? 6 : 5);
    });
    go(steps[at + 1]);
  };
  const goLive = () => run(async () => {
    const s = store || await api.createStore({ name: name.trim(), slug, plan: id, ...(id !== 'starter' && { channel: channel ? 'telegram' : 'whatsapp' }) });
    setStore(s);
    await api.goLive(s.id); go(6);
  });
  const address = (store?.slug || slug) + '.sprii.store';

  const ready = [phone.length === 10, code.length === 6, free === 'ok', true, true][step];
  const heads = [['Open your online store in minutes', 'Sell online and run your store from WhatsApp or Telegram.'],
    ['Check your WhatsApp', `We sent a 6-digit code to +234 ${phone}.`], ['Name your store', 'You can change the name later.'],
    ['Pick your plan', 'Free for 3 weeks, starting when your store goes live.'], ['Pick your channel', 'This is where you run your store.'],
    ['Ready to go live', 'Your 3 free weeks start when you do.'], [id === 'agent' ? 'You’re set up' : 'Your store is live', 'Your 3 free weeks start now.']];

  return (
    <main>
      {step < 6 && <nav>
        <button type="button" aria-label="Back" disabled={!step || busy || !!store} onClick={() => go(steps[at - 1])}>‹</button>
        <progress max={steps.length} value={at + 1} aria-label={`Step ${at + 1} of ${steps.length}`} />
        <small>{at + 1}/{steps.length}</small>
      </nav>}
      {!step && <div className="logo"><b>s</b>sprii</div>}
      <h1>{heads[step][0]}</h1>
      <p>{heads[step][1]}</p>

      <form onSubmit={(e) => { e.preventDefault(); if (ready && !busy && step < 5) submit(); }}>
        {step === 0 && <label>Your WhatsApp number<span className="field"><em>+234</em>
          <input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="801 234 5678" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^(234|0)/, '').slice(0, 10))} /></span></label>}

        {step === 1 && <label>6-digit code<span className="field">
          <input className="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></span></label>}
        {step === 1 && <button type="button" className="ghost" disabled={busy} onClick={() => run(() => api.sendCode('+234' + phone))}>Send a new code</button>}

        {step === 2 && <>
          <label>Store name<span className="field"><input placeholder="e.g. Ada’s Closet" value={name} onChange={(e) => setName(e.target.value)} /></span></label>
          <div className="slug" aria-live="polite"><small>Your store address</small><b>{slug || 'your-store'}.sprii.store</b>
            {slug.length >= 2 && (free === null ? <span className="skeleton" /> : <span className={free === 'ok' ? 'ok' : 'bad'}>{free === 'ok' ? 'Available' : free === 'taken' ? 'Taken. Try another name.' : free === 'reserved' ? 'That address is reserved. Try another name.' : 'Use letters or numbers in the name.'}</span>)}</div>
        </>}

        {step === 3 && <>
          <Pills label="Billing" items={BILLS.map((b) => b[0])} value={bill} onPick={setBill} />
          <small>{['Pay month by month.', 'Quarterly saves 10%.', 'Yearly costs 10 months, so 2 are free.'][bill]}</small>
          {PLANS.map(([k, title, price, note], i) => <button type="button" key={k} className="plan" aria-pressed={plan === i} onClick={() => setPlan(i)}>
            <span><b>{title}</b><b>{naira(price * BILLS[bill][2])}<small>{BILLS[bill][1]}</small></b></span><small>{note}</small></button>)}
          <small>Every store starts on monthly billing.</small>
        </>}

        {step === 4 && <>
          <Pills label="Channel" items={['WhatsApp', 'Telegram']} value={channel} onPick={setChannel} />
          <div className="note">{channel ? 'You will make a bot in Telegram’s BotFather and paste its token when you link it.' : 'Use a number you can give to the store. WhatsApp can ban numbers that use unofficial links like this one, so never send mass messages.'}</div>
          <small>Linking comes after signup.</small>
        </>}

        {step === 5 && <dl>
          {[['Store', name], ['Address', id === 'agent' ? 'No website on this plan' : address], ['Plan', PLANS[plan][1]], ...(id === 'starter' ? [] : [['Channel', channel ? 'Telegram' : 'WhatsApp']]), ['After the trial', naira(base) + '/mo']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>}

        {step === 6 && id !== 'agent' && <div className="slug"><small>Your store link</small><b>{address}</b>
          <button type="button" className="ghost" onClick={() => navigator.clipboard.writeText('https://' + address).then(() => setCopied(true)).catch(() => setError('Could not copy. Press and hold the link instead.'))}>{copied ? 'Copied' : 'Copy link'}</button></div>}

        {error && <div className="error" role="alert">{error}</div>}
        <footer>
          {step < 5 && <button className={'cta' + (busy ? ' busy' : '')} disabled={!ready || busy}><span>{step === 0 ? 'Send my code' : step === 1 ? 'Verify and continue' : 'Continue'}</span></button>}
          {step === 5 && <Hold busy={busy} onDone={goLive} />}
        </footer>
      </form>
    </main>
  );
}
