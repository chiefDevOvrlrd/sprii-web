'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Clock, Menu, MessageCircle, PackageOpen, Search, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import Empty from './Empty';
import { Collection, Grid, Photo, price, ProductView, SearchView } from './Catalog';
import { useRouter } from 'next/navigation';
import { Checkout, Confirmation, naira } from './Checkout';
import type { Order } from '../../lib/api';
import { api, Catalog, Product } from '../../lib/api';

type Line = { slug: string; size: string; qty: number };
function HeroMedia({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.current?.play().catch(() => {}); }, [src]);
  if (!src) return <div className="media nophoto">Hero photo or video</div>;
  if (!/\.(mp4|webm)(\?|$)/i.test(src)) return <div className="media"><img src={src} alt="" /></div>;
  return <div className="media"><video ref={video} src={src} muted loop playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button type="button" onClick={() => playing ? video.current?.pause() : video.current?.play()}>{playing ? 'Pause' : 'Play'}</button></div>;
}
const icons = { menu: Menu, search: Search, cart: ShoppingBag, truck: Truck, shield: ShieldCheck, swap: ArrowLeftRight, chat: MessageCircle };
const Icon = ({ n }: { n: keyof typeof icons }) => { const I = icons[n]; return <I size={22} strokeWidth={1.8} aria-hidden="true" />; };

export default function Shop({ data, base, view, id }: { data: Catalog; base: string; view: string; id?: string }) {
  const { store, products, categories } = data;
  const [cart, setCart] = useState<Line[]>([]);
  const [menu, setMenu] = useState(false);
  const [sale, setSale] = useState(false);
  const { theme, demo, hero } = api.look(store.slug);
  const root = `shop ${theme}`;
  const key = 'cart:' + store.slug;
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => { try { setOrder(JSON.parse(localStorage.getItem('order:' + store.slug) || 'null')); } catch {} }, [store.slug]);
  const placed = (o: Order) => { setOrder(o); save([]); try { localStorage.setItem('order:' + store.slug, JSON.stringify(o)); } catch {} router.push(base + '/done'); };

  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem(key) || '[]')); } catch {} }, [key]);
  const save = (next: Line[]) => { setCart(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };

  if (data.paused) return <div className={root}><header><b>{store.name}</b></header><main><Empty icon={Clock} title="We will be back soon" text={`${store.name} is taking a short break. Orders get answered as soon as we reopen.`} /></main><footer><small>Powered by Sprii</small></footer></div>;

  const lines = cart.flatMap((l) => { const p = products.find((x) => x.slug === l.slug); return p && !p.soldOut ? [{ ...l, p }] : []; });
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + price(l.p) * l.qty, 0);
  const product = products.find((p) => p.slug === id);
  const shown = products.filter((p) => !sale || p.discountPriceNgn != null).slice(0, 8);
  const add = (p: Product, size: string, qty: number) => {
    const found = cart.find((l) => l.slug === p.slug && l.size === size);
    save(found ? cart.map((l) => l === found ? { ...l, qty: l.qty + qty } : l) : [...cart, { slug: p.slug, size, qty }]);
  };
  const change = (l: Line, by: number) => save(cart.map((x) => x.slug === l.slug && x.size === l.size ? { ...x, qty: x.qty + by } : x).filter((x) => x.qty > 0));

  return (
    <div className={root}>
      {demo && <div className="announce">Free delivery in Lagos on orders over ₦50,000. Order on the site or on WhatsApp.</div>}
      <header>
        <button type="button" className="icon burger" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon n="menu" /></button>
        <Link className="brand" href={base || '/'}>{store.name}</Link>
        <nav>{[...categories, { slug: 'sale', name: 'Sale' }].map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`}>{c.name}</Link>)}</nav>
        <Link className="icon find" href={base + '/search'} aria-label="Search"><Icon n="search" /></Link>
        <Link className="icon bag" href={base + '/cart'} aria-label={`Cart, ${count} items`}><Icon n="cart" />{count > 0 && <em>{count}</em>}</Link>
      </header>
      {menu && <div className="menu">{[{ slug: 'all', name: 'All products' }, ...categories, { slug: 'sale', name: 'Sale' }].map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)}>{c.name}</Link>)}</div>}
      <main>
        {view === 'home' && <>
          <section className="hero">
            <HeroMedia src={hero} />
            <div className="copy"><h1>New season, just landed</h1>{demo && <p>Fresh pieces every week. Order on the site or on WhatsApp.</p>}
              <a className="btn solid" href="#new">Shop new arrivals</a><a className="btn" href="#cats">Browse categories</a></div>
          </section>
          <section id="cats"><div className="title"><h2>Shop by category</h2><Link href={base + '/c/all'}>View all</Link></div>
            <div className="cats">{categories.map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`}><span className="nophoto">Photo</span>{c.name}</Link>)}</div></section>
          <section id="new"><h2>New arrivals</h2>
            <div className="tabs">{['All', 'On sale'].map((t, n) => <button type="button" key={t} aria-pressed={sale === !!n} onClick={() => setSale(!!n)}>{t}</button>)}</div>
            {shown.length ? <Grid items={shown} base={base} /> : <Empty icon={PackageOpen} title={products.length ? 'Nothing on sale right now' : 'No products yet'} text="Check back soon." />}
            <Link className="btn center" href={base + '/c/all'}>View all products</Link>
          </section>
          {demo && <section className="chat"><h2>Rather chat than click?</h2><p>Message us on WhatsApp. Our assistant shows the items, takes your order and sends the payment details.</p><span className="btn">Order on WhatsApp</span></section>}
          {demo && <section className="info">{[['Delivery across Nigeria', '[DELIVERY TIME] to your door.', 'truck'], ['Pay safely', api.paymentMethods(store.slug).join(', ') + '.', 'shield'], ['Easy exchange', '[EXCHANGE POLICY]', 'swap'], ['Chat with us', 'We reply on WhatsApp.', 'chat']].map(([a, b, c]) => <div key={a}><Icon n={c as 'chat'} /><span><b>{a}</b><small>{b}</small></span></div>)}</section>}
          {demo && <section><h2>Hear about new drops first</h2><p>New arrivals and restocks, sent when they happen.</p><label>Email address<input type="email" placeholder="you@email.com" /></label><button type="button" className="btn solid" disabled>Subscribe</button></section>}
        </>}

        {view === 'p' && product && <ProductView key={product.slug} data={data} base={base} product={product} demo={demo} onAdd={add} />}
        {view === 'c' && <Collection key={id} data={data} base={base} id={id!} />}
        {view === 'search' && <SearchView data={data} base={base} />}

        {view === 'cart' && <section className="cartpage">
          <h1>Your cart</h1>
          {!lines.length ? <Empty icon={ShoppingBag} title="Your cart is empty" text="Add something you like and it will show up here."><Link className="btn solid" href={base || '/'}>Keep shopping</Link></Empty> : <div className="split">
            <div>{lines.map((l) => <div className="line" key={l.slug + l.size}>
              <Photo src={l.p.photos[1] || l.p.photos[0]} alt="" />
              <div>
                <div className="row"><b>{l.p.name}</b><b>{naira(price(l.p) * l.qty)}</b></div>
                {l.size && <small>Size {l.size}</small>}
                <div className="row"><span className="stepper">
                  <button type="button" aria-label={'One less ' + l.p.name} onClick={() => change(l, -1)}>−</button>{l.qty}
                  <button type="button" aria-label={'One more ' + l.p.name} onClick={() => change(l, 1)}>+</button></span>
                  <button type="button" className="remove" onClick={() => change(l, -l.qty)}>Remove</button></div>
              </div>
            </div>)}</div>
            <aside><h2>Order summary</h2>
              <div className="row"><span>Subtotal</span><span>{naira(subtotal)}</span></div>
              <div className="row"><span>Delivery</span><span>Set at checkout</span></div>
              <div className="row total"><b>Total</b><b>{naira(subtotal)}</b></div>
              {demo ? <Link className="btn solid" href={base + '/checkout'}>Checkout</Link> : <button type="button" className="cta" disabled><span>Checkout opens soon</span></button>}
            </aside>
          </div>}
        </section>}
        {view === 'checkout' && (demo && lines.length
          ? <Checkout slug={store.slug} subtotal={subtotal} onPlaced={placed} lines={lines.map((l) => ({ name: l.p.name, size: l.size, qty: l.qty, total: price(l.p) * l.qty }))} />
          : <Empty icon={ShoppingBag} title="Nothing to check out" text="Add something to your cart first."><Link className="btn solid" href={base || '/'}>Keep shopping</Link></Empty>)}
        {view === 'done' && (order ? <Confirmation order={order} home={base || '/'} />
          : <Empty icon={PackageOpen} title="No order yet" text="Your order will show here after you place it."><Link className="btn solid" href={base || '/'}>Keep shopping</Link></Empty>)}
      </main>
      <footer><b className="brand">{store.name}</b>{demo && <p>Clothes, shoes, perfume and more, from our shop to your door.</p>}
        <h3>Shop</h3>{categories.map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`}>{c.name}</Link>)}
        <small>Powered by Sprii</small></footer>
    </div>
  );
}
