const header = document.getElementById('siteHeader');
const progress = document.getElementById('pageProgress');
const navToggle = document.getElementById('navToggle');
const siteNav = document.getElementById('siteNav');
const backToTop = document.getElementById('backToTop');
const year = document.getElementById('year');
const menuLinks = [...siteNav.querySelectorAll('a')];
const navLinks = menuLinks.filter(link => link.hash && link.pathname === location.pathname);
if (year) year.textContent = new Date().getFullYear();

function updateAnchorOffset() {
  document.documentElement.style.setProperty('--portfolio-anchor-offset', `${Math.ceil(header.getBoundingClientRect().height) + 12}px`);
}
updateAnchorOffset();
if ('ResizeObserver' in window) new ResizeObserver(updateAnchorOffset).observe(header);

if (document.body.classList.contains('portfolio-page') && 'ResizeObserver' in window) {
  const pageTop = target => target.getBoundingClientRect().top + scrollY;
  let pendingAnchor;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !link?.hash || link.target || link.origin !== location.origin || link.pathname !== location.pathname ||
        link.search !== location.search) return;
    const target = document.getElementById(link.hash.slice(1));
    if (target) pendingAnchor = { target, hash: link.hash, top: pageTop(target), until: performance.now() + 1800 };
  });
  for (const event of ['wheel', 'touchstart']) {
    window.addEventListener(event, () => { pendingAnchor = null; }, { passive: true });
  }
  new ResizeObserver(() => {
    if (!pendingAnchor || pendingAnchor.hash !== location.hash || performance.now() > pendingAnchor.until) return;
    const { target, top } = pendingAnchor;
    const nextTop = pageTop(target);
    if (Math.abs(nextTop - top) < 3) return;
    pendingAnchor.top = nextTop;
    target.scrollIntoView({ block: 'start' });
  }).observe(document.querySelector('main'));
}

function onScroll() {
  const root = document.documentElement;
  progress.style.width = `${root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight) * 100}%`;
  header.classList.toggle('scrolled', window.scrollY > 40);
  backToTop.classList.toggle('show', window.scrollY > 600);
  let current = navLinks[0];
  for (const link of navLinks) {
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= 130) current = link;
  }
  if (window.scrollY > 0 && root.scrollHeight - root.scrollTop - root.clientHeight < 2) current = navLinks.at(-1);
  navLinks.forEach(link => {
    link.classList.toggle('active', link === current);
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function closeMenu() {
  siteNav.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => {
  updateAnchorOffset();
  onScroll();
});
onScroll();
navToggle.addEventListener('click', () => navToggle.setAttribute('aria-expanded', String(siteNav.classList.toggle('open'))));
menuLinks.forEach(link => link.addEventListener('click', closeMenu));
const focusAreas = header.querySelector('.header-focus');
if (focusAreas) {
  const contactLinks = focusAreas.nextElementSibling;
  const compactHeader = window.matchMedia('(max-width: 760px)');

  function placeFocusAreas() {
    if (compactHeader.matches) siteNav.append(focusAreas);
    else contactLinks.before(focusAreas);
  }

  focusAreas.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  compactHeader.addEventListener('change', placeFocusAreas);
  placeFocusAreas();
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteNav.classList.contains('open')) {
    closeMenu();
    navToggle.focus();
  }
});
backToTop.addEventListener('click', () => window.scrollTo({ top: 0 }));

const expertiseShortcuts = document.querySelector('.expertise-shortcuts');
if (expertiseShortcuts) {
  const rail = expertiseShortcuts.querySelector('.expertise-shortcuts__rail');
  const controls = expertiseShortcuts.querySelector('.expertise-shortcuts__controls');
  const [previous, next] = controls.querySelectorAll('button');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function updateControls() {
    const limit = rail.scrollWidth - rail.clientWidth;
    controls.hidden = limit <= 2;
    previous.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= limit - 2;
  }

  for (const button of [previous, next]) {
    button.addEventListener('click', () => {
      rail.scrollBy({
        left: Number(button.dataset.expertiseStep) * Math.round(rail.clientWidth * .76),
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    });
  }

  rail.addEventListener('scroll', updateControls, { passive: true });
  rail.addEventListener('expertise-updated', updateControls);
  window.addEventListener('resize', updateControls);
  updateControls();
}

const form = document.getElementById('contactForm');
document.querySelectorAll('[data-request-cv]').forEach(link => link.addEventListener('click', () => {
  const subject = form.elements.namedItem('subject');
  if (!subject.value.trim()) subject.value = 'CV request';
}));
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const note = document.getElementById('formNote');
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;

    if (window.siteAnalytics?.preview) {
      window.siteAnalytics.record('contact_enquiry');
      note.textContent = 'Preview complete. No message was sent.';
      return;
    }

  button.disabled = true;
  note.textContent = 'Sending your message…';
  try {
    const result = await fetch(form.action, {
      method: form.method,
      headers: { Accept: 'application/json' },
      body: new FormData(form),
      signal: AbortSignal.timeout(15000)
    });
    if (!result.ok) throw new Error('Contact form submission failed.');
      window.siteAnalytics?.record('contact_enquiry');
    form.reset();
    note.textContent = 'Thanks for reaching out. I received your message and will follow up by email. — Henry Anda';
  } catch {
    const email = document.querySelector('[data-contact-link="email"]');
    const direct = document.createElement('a');
    direct.href = email?.href || 'mailto:contact@henryanda.com';
    direct.textContent = email?.textContent.trim() || 'contact@henryanda.com';
    note.replaceChildren('I couldn’t confirm that your message was sent. Please try again or email ', direct, '.');
  } finally {
    button.disabled = false;
  }
});
