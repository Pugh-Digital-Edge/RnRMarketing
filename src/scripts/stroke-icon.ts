import type { Morph } from 'morphicons/dom';

// Keep the SVG functional while the optional motion chunk loads or if it fails.
export function strokeIcon(path: SVGPathElement) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let target = path.getAttribute('d')!;
  let driver: Morph | undefined;

  const control = path.closest('button, [role="group"]');
  const prepare = () => {
    events.abort();
    if (!motion.matches) return;
    void import('morphicons/dom').then(({ createMorph }) => {
      driver = createMorph(path, target, { reducedMotion: 'user' });
    }).catch(() => { /* The native path updates below still work. */ });
  };
  const events = new AbortController();
  // A closed mobile menu and unused carousel need no animation engine.
  for (const event of ['pointerenter', 'pointerdown', 'focusin']) {
    control?.addEventListener(event, prepare, { signal: events.signal, passive: true });
  }

  return (next: string) => {
    if (target === next) return;
    target = next;
    if (driver) driver.morphTo(next, 'snappy');
    else path.setAttribute('d', next);
  };
}
