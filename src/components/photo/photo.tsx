import { useState } from 'react';

// Product photo: a moving gray shape (skeleton loading) until the whole photo is here.
// alt='' : the name is written right next to it, a screen reader would read it twice
export function Photo({ src, className = '' }: { src: string; className?: string }) {
  const [loading, setLoading] = useState(true);
  const done = () => setLoading(false);
  return <img src={src} alt='' loading='lazy' className={`${className} ${loading ? 'skeleton' : ''}`} onLoad={done} onError={done} />;
}
