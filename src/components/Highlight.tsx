import type { Part } from '../lib/view';

export const Highlight = ({ parts }: { parts: Part[] }) => (
  <>{parts.map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}</>
);
