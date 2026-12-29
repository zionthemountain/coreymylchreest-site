/**
 * Filmic Motion Engine
 * - Scroll-linked fixed backdrop zoom & veil (--hero-progress)
 * - Global scroll progress hairline (--scroll-progress)
 * - IntersectionObserver scroll reveals ([data-reveal], [data-reveal-stagger])
 * - Subtle parallax image plates ([data-parallax])
 * - Interactive 3D foil tilt & specular sheen on .member-card
 * - Honors prefers-reduced-motion: reduce
 */
export function initMotion(): void {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector<HTMLElement>('.site-header');
  const progressEl = document.getElementById('scroll-progress');

  // Assign stagger indices before observing
  const staggerGroups = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal-stagger]'));
  for (const group of staggerGroups) {
    Array.from(group.children).forEach((child, idx) => {
      if (child instanceof HTMLElement) {
        child.style.setProperty('--stagger-i', String(Math.min(idx, 12)));
      }
    });
  }

  // Reveal all immediately if reduced motion or no IntersectionObserver
  const revealTargets = Array.from(
    document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-stagger]')
  );

  if (reducedMotion || !('IntersectionObserver' in window)) {
    for (const el of revealTargets) {
      el.classList.add('is-revealed');
    }
    root.style.setProperty('--hero-progress', '0');
    root.style.setProperty('--scroll-progress', '0');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px 0px 0px' }
  );

  const sweepReveals = () => {
    const vh = window.innerHeight;
    for (const el of revealTargets) {
      if (el.classList.contains('is-revealed')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh) {
        el.classList.add('is-revealed');
        observer.unobserve(el);
      }
    }
  };

  for (const el of revealTargets) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      el.classList.add('is-revealed');
    } else {
      observer.observe(el);
    }
  }

  // Scroll-linked backdrop, hero drift, header glass state, and parallax plates
  const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  let ticking = false;
  let revealSweepTimer: number | undefined;

  const updateOnScroll = () => {
    const scrollY = window.scrollY;
    const vh = Math.max(window.innerHeight, 1);
    const docHeight = document.documentElement.scrollHeight - vh;

    const scrollRatio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
    const heroRatio = Math.min(1, Math.max(0, scrollY / (vh * 0.92)));

    root.style.setProperty('--scroll-progress', scrollRatio.toFixed(4));
    root.style.setProperty('--hero-progress', heroRatio.toFixed(4));

    if (progressEl) {
      progressEl.style.transform = `scaleX(${scrollRatio})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 40);
    }

    if (parallaxEls.length > 0) {
      for (const el of parallaxEls) {
        const speed = Number(el.dataset.parallax || 0.08);
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-48, Math.min(48, -centerOffset * speed));
        el.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
      }
    }

    ticking = false;
  };

  updateOnScroll();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
      if (revealSweepTimer !== undefined) {
        window.clearTimeout(revealSweepTimer);
      }
      revealSweepTimer = window.setTimeout(sweepReveals, 150);
    },
    { passive: true }
  );
  window.addEventListener('scrollend', sweepReveals, { passive: true });

  // Subtle 3D tilt + specular foil glare on membership cards (fine pointers only)
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer) {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-card]'));
    for (const card of cards) {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const tiltY = (x - 0.5) * 12;
        const tiltX = (0.5 - y) * 12;
        card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
        card.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
        card.style.removeProperty('--glare-x');
        card.style.removeProperty('--glare-y');
      });
    }
  }
}
