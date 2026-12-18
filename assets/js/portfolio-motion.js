const grids = ['.project-grid', '.expertise-grid', '.timeline'];

export function animatePortfolioCards(mode) {
  document.documentElement.dataset.cardMotion = mode;
  if (mode === 'off' || !('IntersectionObserver' in window)) return;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const seen = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    const grouped = new Map();
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motionPreference.matches || target.matches(':focus-within, :target')) continue;

      const position = grouped.get(target.parentElement) ?? 0;
      grouped.set(target.parentElement, position + 1);
      target.style.setProperty('--entry-delay', `${Math.min(position, 3) * 70}ms`);
      target.classList.add('portfolio-card-enter');
      target.addEventListener('animationend', () => target.classList.remove('portfolio-card-enter'), { once: true });
    }
  }, { threshold: 0.13 });

  document.querySelectorAll('[data-section-intro]').forEach(intro => observer.observe(intro));

  for (const selector of grids) {
    const grid = document.querySelector(selector);
    const observeCards = () => {
      for (const card of grid.children) {
        if (seen.has(card)) continue;
        seen.add(card);
        observer.observe(card);
      }
    };
    observeCards();
    new MutationObserver(observeCards).observe(grid, { childList: true });
  }
}
