'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Catalog, Product } from '../../lib/api';

type Line = { slug: string; size: string; qty: number };
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
const price = (p: Product) => p.discountPriceNgn ?? p.priceNgn;
const Price = ({ p }: { p: Product }) => <span><b>{naira(price(p))}</b> {p.discountPriceNgn != null && <s>{naira(p.priceNgn)}</s>}</span>;
const Photo = ({ src, alt }: { src?: string; alt: string }) => src ? <img src={src} alt={alt} loading="lazy" /> : <div className="nophoto">No photo</div>;

export default function Shop({ data, base, view, id }: { data: Catalog; base: string; view: string; id?: string }) {
  const { store, products, categories } = data;
  const [cart, setCart] = useState<Line[]>([]);
  const [cat, setCat] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(false);
  const [size, setSize] = useState('');
  const [added, setAdded] = useState(false);
  const key = 'cart:' + store.slug;

  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem(key) || '[]')); } catch {} }, [key]);
  const save = (next: Line[]) => { setCart(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };

  if (data.paused) return <div className="shop"><header><b>{store.name}</b></header><main className="empty"><h1>We will be back soon</h1><p>{store.name} is taking a short break.</p></main><footer>Powered by Sprii</footer></div>;

  const lines = cart.flatMap((l) => { const p = products.find((x) => x.slug === l.slug); return p && !p.soldOut ? [{ ...l, p }] : []; });
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const product = products.find((p) => p.slug === id);
  const shown = products.filter((p) => (!cat || p.category === cat) && p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const add = (p: Product) => {
    const found = cart.find((l) => l.slug === p.slug && l.size === size);
    save(found ? cart.map((l) => l === found ? { ...l, qty: l.qty + 1 } : l) : [...cart, { slug: p.slug, size, qty: 1 }]);
    setAdded(true);
  };
  const change = (l: Line, by: number) => save(cart.map((x) => x.slug === l.slug && x.size === l.size ? { ...x, qty: x.qty + by } : x).filter((x) => x.qty > 0));

  return (
    <div className="shop">
      <header>
        <Link href={base || '/'}><b>{store.name}</b></Link>
        {view === 'home' && <div className={'search' + (search ? ' open' : '')}>
          <input aria-label="Search products" placeholder="Search" tabIndex={search ? 0 : -1} value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" aria-expanded={search} onClick={() => { setSearch(!search); setQuery(''); }}>{search ? 'Close' : 'Search'}</button>
        </div>}
        <Link className="bag" href={base + '/cart'}>Cart ({count})</Link>
      </header>
      <main>
        {view === 'home' && <>
          <section className="hero"><h1>New arrivals</h1><p>Fresh from {store.name}.</p></section>
          <div className="chips">{[{ slug: '', name: 'All' }, ...categories].map((c) => <button type="button" key={c.slug} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>)}</div>
          {!shown.length && <p>{products.length ? 'Nothing matches. Try another word.' : 'No products yet. Check back soon.'}</p>}
          <div className="grid">{shown.map((p) => <Link key={p.slug} href={`${base}/p/${p.slug}`} className="card">
            <Photo src={p.photos[1] || p.photos[0]} alt="" /><span>{p.name}</span><Price p={p} />{p.soldOut && <small>Sold out</small>}</Link>)}</div>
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

        {view === 'cart' && <>
          <h1>Your cart</h1>
          {!lines.length ? <p>Your cart is empty. <Link href={base || '/'}>Keep shopping</Link></p> : <>
            {lines.map((l) => <div className="line" key={l.slug + l.size}>
              <div><b>{l.p.name}</b><small>{l.size && `Size ${l.size} · `}{naira(price(l.p) * l.qty)}</small></div>
              <button type="button" aria-label={'One less ' + l.p.name} onClick={() => change(l, -1)}>−</button>{l.qty}
              <button type="button" aria-label={'One more ' + l.p.name} onClick={() => change(l, 1)}>+</button>
            </div>)}
            <p>Subtotal <b>{naira(lines.reduce((n, l) => n + price(l.p) * l.qty, 0))}</b>. Delivery is set at checkout.</p>
            <button type="button" className="cta" disabled><span>Checkout opens soon</span></button>
          </>}
        </>}
      </main>
      <footer>{store.name} · Powered by Sprii</footer>
    </div>
  );
}
