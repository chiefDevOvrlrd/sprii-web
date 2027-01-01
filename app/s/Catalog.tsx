'use client';
import { useState } from 'react';
import Link from 'next/link';
import { SearchX } from 'lucide-react';
import Empty from './Empty';
import { naira } from './Checkout';
import { api, Catalog, Product } from '../../lib/api';

export const price = (p: Product) => p.discountPriceNgn ?? p.priceNgn;
export const Photo = ({ src, alt }: { src?: string; alt: string }) => src ? <img src={src} alt={alt} loading="lazy" /> : <div className="nophoto">No photo</div>;
export const Price = ({ p }: { p: Product }) => <span><b>{naira(price(p))}</b> {p.discountPriceNgn != null && <><s>{naira(p.priceNgn)}</s>{p.discountTitle && <span className="deal">{p.discountTitle}</span>}</>}</span>;

export const Grid = ({ items, base }: { items: Product[]; base: string }) => (
  <div className="grid">{items.map((p) => <article key={p.slug}>
    <Link className="cover" href={`${base}/p/${p.slug}`} aria-label={p.name}><Photo src={p.photos[1] || p.photos[0]} alt={p.name} /></Link>
    {p.discountPriceNgn != null && <em>-{Math.round((1 - p.discountPriceNgn / p.priceNgn) * 100)}%</em>}
    <span className="name">{p.name}</span><Price p={p} />{p.soldOut && <small>Sold out</small>}
  </article>)}</div>
);

export function ProductView({ data, base, product: p, demo, onAdd }: { data: Catalog; base: string; product: Product; demo: boolean; onAdd: (p: Product, size: string, qty: number) => void }) {
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [shot, setShot] = useState(0);
  const [added, setAdded] = useState(false);
  // photos[1] is the square thumbnail of the main photo, so the gallery skips it
  const shots = p.photos.filter((_, i) => i !== 1);
  const more = data.products.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4);
  const need = !!p.sizes.length && !size;
  const info = [['Description', p.description], ...(demo ? [['Delivery', '[DELIVERY INFO]'], ['Payment', api.paymentMethods(data.store.slug).join(', ') + '.'], ['Exchange policy', '[EXCHANGE POLICY]']] : [])].filter(([, t]) => t);
  return (
    <>
      <div className="product">
        <div><Photo src={shots[shot]} alt={p.name} />
          {shots.length > 1 && <div className="thumbs">{shots.map((s, i) => <button type="button" key={s} aria-label={`Photo ${i + 1}`} aria-pressed={i === shot} onClick={() => setShot(i)}><img src={s} alt="" /></button>)}</div>}</div>
        <div>
          <h1>{p.name}</h1>
          <div className="big"><Price p={p} /></div>
          {p.discountPriceNgn != null && <div className="save">Save {naira(p.priceNgn - p.discountPriceNgn)}</div>}
          {!!p.sizes.length && <><div><b>Size{size && `: ${size}`}</b></div><div className="chips">{p.sizes.map((s) => <button type="button" key={s} aria-pressed={size === s} onClick={() => { setSize(s); setAdded(false); }}>{s}</button>)}</div></>}
          <div className="buy">
            <span className="stepper"><button type="button" aria-label="One less" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span aria-live="polite">{qty}</span><button type="button" aria-label="One more" onClick={() => setQty(qty + 1)}>+</button></span>
            <button type="button" className="cta" disabled={p.soldOut || need} onClick={() => { onAdd(p, size, qty); setAdded(true); }}><span>{p.soldOut ? 'Sold out' : need ? 'Pick a size' : 'Add to cart'}</span></button>
          </div>
          {added && <p role="status">Added. <Link href={base + '/cart'}>View cart</Link></p>}
          {demo && <span className="btn wide">Order this on WhatsApp</span>}
          <div className="folds">{info.map(([t, body], i) => <details key={t} open={!i}><summary>{t}</summary><p>{body}</p></details>)}</div>
        </div>
      </div>
      {!!more.length && <section><h2>You may also like</h2><Grid items={more} base={base} /></section>}
    </>
  );
}

export function Collection({ data, base, id }: { data: Catalog; base: string; id: string }) {
  const [sort, setSort] = useState('new');
  const [limit, setLimit] = useState(12);
  const chips = [{ slug: 'all', name: 'All' }, { slug: 'sale', name: 'On sale' }, ...data.categories];
  const items = data.products.filter((p) => id === 'all' || (id === 'sale' ? p.discountPriceNgn != null : p.category === id));
  if (sort !== 'new') items.sort((a, b) => (price(a) - price(b)) * (sort === 'low' ? 1 : -1));
  return (
    <section>
      <h1>{id === 'all' ? 'All products' : chips.find((c) => c.slug === id)?.name}</h1>
      <p>{items.length} {items.length === 1 ? 'item' : 'items'}</p>
      <div className="chips">{chips.map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`} aria-current={c.slug === id ? 'page' : undefined}>{c.name}</Link>)}</div>
      <label className="sort">Sort by<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label>
      {items.length ? <Grid items={items.slice(0, limit)} base={base} /> : <Empty icon={SearchX} title="Nothing here yet" text="Try another category." />}
      {items.length > limit && <button type="button" className="btn center" onClick={() => setLimit(limit + 12)}>Load more</button>}
    </section>
  );
}

export function SearchView({ data, base }: { data: Catalog; base: string }) {
  const [q, setQ] = useState('');
  const found = data.products.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <section>
      <h1>Search</h1>
      <label>Search the store<input className="searchbox" type="search" autoFocus placeholder="Search the store" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <p aria-live="polite">{found.length} {found.length === 1 ? 'item' : 'items'}{q.trim() && ` for “${q.trim()}”`}</p>
      {found.length ? <Grid items={found} base={base} /> : <Empty icon={SearchX} title="Nothing matches that yet" text="Check the spelling, try a shorter word, or browse a category.">
        <div className="chips">{data.categories.map((c) => <Link key={c.slug} href={`${base}/c/${c.slug}`}>{c.name}</Link>)}<Link href={base + '/c/sale'}>Sale</Link></div></Empty>}
    </section>
  );
}
