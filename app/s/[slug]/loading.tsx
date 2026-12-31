export default function Loading() {
  return <div className="shop"><main className="grid" aria-label="Loading store">{[1, 2, 3, 4].map((n) => <div key={n} className="nophoto skeleton-card" />)}</main></div>;
}
