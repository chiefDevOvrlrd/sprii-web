'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Clock, Heart, Menu, MessageCircle, PackageOpen, Search, SearchX, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import Empty from './Empty';
import { api, Catalog, Product } from '../../lib/api';

type Line = { slug: string; size: string; qty: number };
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
const price = (p: Product) => p.discountPriceNgn ?? p.priceNgn;
const Price = ({ p }: { p: Product }) => <span><b>{naira(price(p))}</b> {p.discountPriceNgn != null && <s>{naira(p.priceNgn)}</s>}</span>;
function HeroMedia({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.current?.play().catch(() => {}); }, [src]);
  if (!src) return <div className="media nophoto">Hero photo or video</div>;
  if (!/\.(mp4|webm)(\?|$)/i.test(src)) return <div className="media"><img src={src} alt="" /></div>;
  return <div className="media"><video ref={video} src={src} muted loop playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button type="button" onClick={() => playing ? video.current?.pause() : video.current?.play()}>{playing ? 'Pause' : 'Play'}</button></div>;
}
const icons = { menu: Menu, search: Search, heart: Heart, cart: ShoppingBag, truck: Truck, shield: ShieldCheck, swap: ArrowLeftRight, chat: MessageCircle };
const Icon = ({ n }: { n: keyof typeof icons }) => { const I = icons[n]; return <I size={22} strokeWidth={1.8} aria-hidden="true" />; };
const Photo = ({ src, alt }: { src?: string; alt: string }) => src ? <img src={src} alt={alt} loading="lazy" /> : <div className="nophoto">No photo</div>;

export default function Shop({ data, base, view, id }: { data: Catalog; base: string; view: string; id?: string }) {
  const { store, products, categories } = data;
  const [cart, setCart] = useState<Line[]>([]);
  const [cat, setCat] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(false);
  const [size, setSize] = useState('');
  const [added, setAdded] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sale, setSale] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const { theme, demo, hero } = api.look(store.slug);
  const root = `shop ${theme}`;
  const key = 'cart:' + store.slug;

  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem(key) || '[]')); } catch {} }, [key]);
  const save = (next: Line[]) => { setCart(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };

  if (data.paused) return <div className={root}><header><b>{store.name}</b></header><main><Empty icon={Clock} title="We will be back soon" text={`${store.name} is taking a short break. Orders get answered as soon as we reopen.`} /></main><footer>Powered by Sprii</footer></div>;

  const lines = cart.flatMap((l) => { const p = products.find((x) => x.slug === l.slug); return p && !p.soldOut ? [{ ...l, p }] : []; });
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + price(l.p) * l.qty, 0);
  const product = products.find((p) => p.slug === id);
  const shown = products.filter((p) => (!cat || p.category === cat) && (!sale || p.discountPriceNgn != null) && p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const add = (p: Product) => {
    const found = cart.find((l) => l.slug === p.slug && l.size === size);
    save(found ? cart.map((l) => l === found ? { ...l, qty: l.qty + 1 } : l) : [...cart, { slug: p.slug, size, qty: 1 }]);
    setAdded(true);
  };
  const change = (l: Line, by: number) => save(cart.map((x) => x.slug === l.slug && x.size === l.size ? { ...x, qty: x.qty + by } : x).filter((x) => x.qty > 0));

  return (
    <div className={root}>
      {demo && <div className="announce">Free delivery in Lagos on orders over ₦50,000. Order on the site or on WhatsApp.</div>}
      <header>
        <button type="button" className="icon burger" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon n="menu" /></button>
        <Link className="brand" href={base || '/'}>{store.name}</Link>
        <nav>{categories.map((c) => <Link key={c.slug} href={base || '/'} onClick={() => setCat(c.slug)}>{c.name}</Link>)}</nav>
        <div className={'search' + (search ? ' open' : '')}>
          {view === 'home' && <><input aria-label="Search products" placeholder="Search" tabIndex={search ? 0 : -1} value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" className="icon" aria-label="Search" aria-expanded={search} onClick={() => { setSearch(!search); setQuery(''); }}><Icon n="search" /></button></>}
        </div>
        <Link className="icon bag" href={base + '/cart'} aria-label={`Cart, ${count} items`}><Icon n="cart" />{count > 0 && <em>{count}</em>}</Link>
      </header>
      {menu && <div className="menu">{categories.map((c) => <Link key={c.slug} href={base || '/'} onClick={() => { setCat(c.slug); setMenu(false); }}>{c.name}</Link>)}</div>}
      <main>
        {view === 'home' && <>
          <section className="hero">
            <HeroMedia src={hero} />
            <div className="copy"><h1>New season, just landed</h1><p>Fresh pieces every week. Order on the site or on WhatsApp.</p>
              <a className="btn solid" href="#new">Shop new arrivals</a><a className="btn" href="#cats">Browse categories</a></div>
          </section>
          <section id="cats"><div className="title"><h2>Shop by category</h2><button type="button" onClick={() => setCat('')}>View all</button></div>
            <div className="cats">{categories.map((c) => <button type="button" key={c.slug} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}><span className="nophoto">Photo</span>{c.name}</button>)}</div></section>
          <section id="new"><h2>New arrivals</h2>
            <div className="tabs">{['All', 'On sale'].map((t, n) => <button type="button" key={t} aria-pressed={sale === !!n} onClick={() => setSale(!!n)}>{t}</button>)}</div>
            {!shown.length && (products.length
              ? <Empty icon={SearchX} title="Nothing matches that yet" text="Try another word or category."><button type="button" className="btn" onClick={() => { setCat(''); setSale(false); setQuery(''); }}>Clear filters</button></Empty>
              : <Empty icon={PackageOpen} title="No products yet" text="New items are on the way. Check back soon." />)}
            <div className="grid">{shown.map((p) => <article key={p.slug}>
              <Link href={`${base}/p/${p.slug}`}><Photo src={p.photos[1] || p.photos[0]} alt={p.name} /></Link>
              {p.discountPriceNgn != null && <em>-{Math.round((1 - p.discountPriceNgn / p.priceNgn) * 100)}%</em>}
              <button type="button" className="heart" aria-label={'Save ' + p.name} aria-pressed={liked.includes(p.slug)} onClick={() => setLiked(liked.includes(p.slug) ? liked.filter((x) => x !== p.slug) : [...liked, p.slug])}><Icon n="heart" /></button>
              <span className="name">{p.name}</span><Price p={p} />
              {p.soldOut ? <span className="btn">Sold out</span> : p.sizes.length ? <Link className="btn" href={`${base}/p/${p.slug}`}>Add to cart</Link> : <button type="button" className="btn" onClick={() => add(p)}>Add to cart</button>}
            </article>)}</div>
            <button type="button" className="btn center" onClick={() => { setCat(''); setSale(false); setQuery(''); }}>View all products</button>
          </section>
          {demo && <section className="chat"><h2>Rather chat than click?</h2><p>Message us on WhatsApp. Our assistant shows the items, takes your order and sends the payment details.</p><span className="btn">Order on WhatsApp</span></section>}
          {demo && <section className="info">{([['Delivery across Nigeria', '[DELIVERY TIME] to your door.', 'truck'], ['Pay safely', 'Bank transfer, card or pay on delivery.', 'shield'], ['Easy exchange', '[EXCHANGE POLICY]', 'swap'], ['Chat with us', 'We reply on WhatsApp.', 'chat']] as const).map(([a, b, c]) => <div key={a}><Icon n={c} /><span><b>{a}</b><small>{b}</small></span></div>)}</section>}
          {demo && <section><h2>Hear about new drops first</h2><p>New arrivals and restocks, sent when they happen.</p><label>Email address<input type="email" placeholder="you@email.com" /></label><button type="button" className="btn solid" disabled>Subscribe</button></section>}
        </>}

        {view === 'p' && product && <div className="product">
          <Photo src={product.photos[0]} alt={product.name} />
          <div>
            <h1>{product.name}</h1><Price p={product} /><p>{product.description}</p>
            {!!product.sizes.length && <><b>Size</b><div className="chips">{product.sizes.map((s) => <button type="button" key={s} aria-pressed={size === s} onClick={() => { setSize(s); setAdded(false); }}>{s}</button>)}</div></>}
            <button type="button" className="cta" disabled={product.soldOut || (!!product.sizes.length && !size)} onClick={() => add(product)}>
              <span>{product.soldOut ? 'Sold out' : product.sizes.length && !size ? 'Pick a size' : 'Add to cart'}</span></button>
            {added && <p role="status">Added. <Link href={base + '/cart'}>View cart</Link></p>}
          </div>
        </div>}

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
              <button type="button" className="cta" disabled><span>Checkout opens soon</span></button>
            </aside>
          </div>}
        </section>}
      </main>
      <footer><b className="brand">{store.name}</b><p>Clothes, shoes, perfume and more, from our shop to your door.</p>
        <h3>Shop</h3>{categories.map((c) => <Link key={c.slug} href={base || '/'} onClick={() => setCat(c.slug)}>{c.name}</Link>)}
        <small>{store.name} · Powered by Sprii</small></footer>
    </div>
  );
}
