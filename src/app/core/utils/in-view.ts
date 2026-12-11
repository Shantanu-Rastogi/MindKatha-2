/**
 * Calls back once, the first time an element scrolls into view.
 * All callers share one IntersectionObserver instead of creating one each.
 * Returns a function that cancels the watch.
 */
const callbacks = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const run = callbacks.get(entry.target);
          callbacks.delete(entry.target);
          observer?.unobserve(entry.target);
          run?.();
        }
      },
      // Fire a little before the element's top edge clears the bottom of the screen
      { rootMargin: '0px 0px -6% 0px', threshold: 0.01 }
    );
  }
  return observer;
}

export function canAnimateOnScroll(): boolean {
  return (
    typeof window !== 'undefined' &&
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function onceInView(element: Element, callback: () => void): () => void {
  callbacks.set(element, callback);
  getObserver().observe(element);
  return () => {
    callbacks.delete(element);
    observer?.unobserve(element);
  };
}
