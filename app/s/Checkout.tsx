'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api, Order, OrderLine } from '../../lib/api';

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

export function Checkout({ slug, lines, subtotal, onPlaced }: { slug: string; lines: OrderLine[]; subtotal: number; onPlaced: (o: Order) => void }) {
  const areas = api.deliveryAreas(slug);
  const methods = api.paymentMethods(slug);
  const [pay, setPay] = useState(methods[0]);
  const [f, setF] = useState({ name: '', phone: '', email: '', street: '', city: '', area: '' });
  const [pickup, setPickup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const zone = areas.find((a) => a.id === f.area);
  const quote = !pickup && f.area === 'other';
  const fee = pickup ? 0 : zone ? zone.fee : null;
  const field = (k: keyof typeof f, label: string, type = 'text', required = true) =>
    <label>{label}<input type={type} required={required} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;

  const badPhone = () => !/^(0|\+?234)[789]\d{9}$/.test(f.phone.replace(/\s/g, ''));
  const [touched, setTouched] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (badPhone()) return setTouched(true);
    setBusy(true); setError('');
    try { onPlaced(await api.placeOrder(slug, { ...f, pickup, lines, fee, pay })); }
    catch (x: any) { setError(x.message); setBusy(false); }
  }

  return (
    <section className="cartpage">
      <h1>Checkout</h1>
      <ol className="steps"><li>Cart</li><li aria-current="step">Details</li><li>Payment</li></ol>
      <div className="split">
        <form onSubmit={submit} className="checkout">
          <h2>Contact</h2>
          {field('name', 'Full name')}<label>Phone number<input type="tel" inputMode="tel" autoComplete="tel" placeholder="0801 234 5678" required value={f.phone} aria-invalid={touched && badPhone()} onBlur={() => setTouched(!!f.phone)} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
          {touched && badPhone() ? <div className="error" role="alert">Enter a Nigerian phone number, like 0801 234 5678.</div> : <small>For delivery updates</small>}{field('email', 'Email (optional)', 'email', false)}
          <h2>Delivery</h2>
          {[false, true].map((p) => <label className="choice" key={String(p)}><input type="radio" name="how" checked={pickup === p} onChange={() => setPickup(p)} />{p ? 'Pick up from the store (free)' : 'Deliver to me'}</label>)}
          {!pickup && <>
            {field('street', 'Street address')}
            <label>Delivery area<select required value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
              <option value="">Choose your area</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}, {naira(a.fee)}</option>)}
              <option value="other">My area is not listed</option></select></label>
            <small>{quote ? 'We message you the delivery fee on WhatsApp before you pay.' : zone ? `Delivery to ${zone.name} takes ${zone.eta}.` : ''}</small>
            {field('city', 'City or town')}
          </>}
          <h2>Payment</h2>
          {methods.map((m) => <label className="choice" key={m}><input type="radio" name="pay" checked={pay === m} onChange={() => setPay(m)} />{m}</label>)}
          <small>{quote ? 'Wait for your delivery fee before you pay.' : pay === 'Bank transfer' ? 'We show the account details after you place the order.' : pay === 'Card' ? 'We send you a secure payment link after you place the order.' : 'You pay when your order arrives.'}</small>
          {error && <div className="error" role="alert">{error}</div>}
          <button className={'cta' + (busy ? ' busy' : '')} disabled={busy}><span>Place order</span></button>
        </form>
        <aside><h2>Order summary</h2>
          {lines.map((l) => <div className="row" key={l.name + l.size}><span>{l.qty} × {l.name}{l.size && ` (${l.size})`}</span><span>{naira(l.total)}</span></div>)}
          <div className="row"><span>Subtotal</span><span>{naira(subtotal)}</span></div>
          <div className="row"><span>Delivery</span><span>{quote ? 'Quote to follow' : fee === null ? 'Choose an area' : naira(fee)}</span></div>
          <div className="row total"><b>{quote ? 'Total before delivery' : 'Total'}</b><b>{naira(subtotal + (fee ?? 0))}</b></div>
          <small>Your details are only used for this order.</small>
        </aside>
      </div>
    </section>
  );
}

export function Confirmation({ order, home }: { order: Order; home: string }) {
  const quote = order.fee === null;
  return (
    <section className="cartpage done">
      <h1>Thank you, order placed</h1>
      <p>Your order number is <b>#{order.number}</b>.</p>
      <div className="box">
        {order.lines.map((l) => <div className="row" key={l.name + l.size}><span>{l.name} × {l.qty}</span><span>{naira(l.total)}</span></div>)}
        <div className="row"><span>Delivery</span><span>{quote ? 'Quote to follow' : naira(order.fee!)}</span></div>
        <div className="row total"><b>{quote ? 'Total before delivery' : 'Total'}</b><b>{naira(order.total)}</b></div>
      </div>
      <p>{quote ? 'We will message you the delivery fee on WhatsApp. Please do not pay until you have it.' : order.pay === 'Card' ? 'We will send your card payment link on WhatsApp.' : order.pay === 'Pay on delivery' ? 'Pay the rider when your order arrives.' : `Pay by bank transfer to ${order.bank}, and send the receipt on WhatsApp.`}</p>
      <h2>What happens next</h2>
      <ol><li><b>We confirm your {order.pay === 'Pay on delivery' ? 'order' : 'payment'}.</b> You get a message on WhatsApp.</li><li><b>We pack your order.</b> Usually the same day.</li><li><b>Delivery.</b> We send you the rider’s number.</li></ol>
      <Link className="btn solid" href={home}>Keep shopping</Link>
    </section>
  );
}
