import Link from 'next/link';
import { SearchX } from 'lucide-react';
import Empty from '../Empty';

export default function NotFound() {
  return <div className="shop"><main><Empty icon={SearchX} title="We cannot find that page" text="The link may be old or the item may be sold out."><Link className="btn solid" href="/">Go to the home page</Link></Empty></main></div>;
}
