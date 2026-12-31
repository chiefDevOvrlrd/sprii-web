import { LucideIcon, Sparkle } from 'lucide-react';

export default function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="art" aria-hidden="true"><i /><i /><span><Icon size={56} strokeWidth={1.4} /></span><Sparkle className="s1" size={22} /><Sparkle className="s2" size={14} /></div>
      <h2>{title}</h2><p>{text}</p>{children}
    </div>
  );
}
