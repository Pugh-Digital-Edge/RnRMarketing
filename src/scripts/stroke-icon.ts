import type { Morph } from 'morphicons/dom';

// Keep the SVG functional while the optional motion chunk loads or if it fails.
export function strokeIcon(path: SVGPathElement) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let target = path.getAttribute('d')!;
  let driver: Morph | undefined;

  if (motion.matches) {
    import('morphicons/dom').then(({ createMorph }) => {
      driver = createMorph(path, target, { reducedMotion: 'user' });
    }).catch(() => { /* The native path updates below still work. */ });
  }

  return (next: string) => {
    if (target === next) return;
    target = next;
    if (driver) driver.morphTo(next, 'snappy');
    else path.setAttribute('d', next);
  };
}
