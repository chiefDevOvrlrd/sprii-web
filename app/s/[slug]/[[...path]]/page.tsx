import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { api } from '../../../../lib/api';
import Shop from '../../Shop';

export default async function Page({ params }: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path = [] } = await params;
  const data = await api.catalog(slug);
  if (!data) notFound();
  const onSubdomain = (await headers()).get('host')?.startsWith(slug + '.');
  const [view, id] = path;
  if (view && !(['cart', 'checkout', 'done', 'search'].includes(view) && !id) && !(view === 'c' && (id === 'all' || id === 'sale' || data.categories.some((c) => c.slug === id))) && !(view === 'p' && data.products.some((p) => p.slug === id))) notFound();
  return <Shop data={data} base={onSubdomain ? '' : `/s/${slug}`} view={view || 'home'} id={id} />;
}
