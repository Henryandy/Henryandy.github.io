import { contentURL } from './content-url.js';
import { domains, kinds, readingMinutes, sections } from './research-schema.js';
import { renderDataTable } from './research-tables.js';
import { indexedResearchSlugs } from './research-indexed.js';
import { researchStructuredData } from './research-metadata.js';

const endpoint = '/.netlify/functions/portfolio-research';
const site = 'https://henryanda.com';
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

function link(destination, label, className) {
  const node = element('a', label, className);
  node.href = destination;
  return node;
}

function itemURL(entry) {
  return indexedResearchSlugs.has(entry.slug) ? `/research/${entry.slug}/` : `/research/entry/?slug=${encodeURIComponent(entry.slug)}`;
}

function urlFor(value) {
  if (/^asset:[a-f0-9-]{36}\.(?:png|jpg|webp|pdf)$/.test(value)) {
    const url = contentURL(endpoint);
    url.searchParams.set('asset', value.slice(6));
    return url.href;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function image(item) {
  const url = urlFor(item.url);
  if (!url) return null;
  const node = document.createElement('img');
  node.src = url;
  node.alt = item.label;
  node.loading = 'lazy';
  node.decoding = 'async';
  return node;
}

function dateNode(date) {
  const node = element('time', new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)));
  node.dateTime = date;
  return node;
}

function card(entry, compact = false) {
  const item = element('article', null, 'research-card');
  const cover = !compact && entry.cover?.[0] && image(entry.cover[0]);
  if (cover) item.append(cover);
  const copy = element('div', null, 'research-card-copy');
  const meta = element('p', null, 'research-entry-meta');
  meta.append(element('span', entry.status, 'research-status'), element('span', domains[entry.domain][0]));
  const heading = element('h3');
  heading.append(link(itemURL(entry), entry.title));
  copy.append(meta, heading, element('p', entry.summary));
  const minutes = readingMinutes(entry);
  if (entry.date || minutes) {
    const line = element('p', null, 'research-card-date');
    if (entry.date) line.append(dateNode(entry.date));
    if (minutes) line.append(document.createTextNode(`${entry.date ? ' · ' : ''}${minutes} min read`));
    copy.append(line);
  }
  item.append(copy);
  return item;
}

async function loadEntries() {
  const response = await fetch(contentURL(endpoint), { credentials: 'omit', signal: AbortSignal.timeout(8500) });
  const fallback = response.status === 404 ? await fetch('/assets/data/research.json') : response;
  if (!fallback.ok) throw new Error('Research catalogue unavailable.');
  return (await fallback.json()).filter(entry => entry.visibility === 'published' && Object.hasOwn(domains, entry.domain) && Object.hasOwn(kinds, entry.kind));
}

function buildDomains(root) {
  for (const [id, [title, , icon]] of Object.entries(domains)) {
    const block = element('article', null, 'research-domain');
    const mark = element('i', null, `fas ${icon}`);
    mark.setAttribute('aria-hidden', 'true');
    const heading = element('h3');
    const related = link('#records', title);
    related.dataset.relatedDomain = id;
    heading.append(related);
    block.append(mark, heading);
    root.append(block);
  }
  root.closest('section').hidden = false;
}

function hub(entries) {
  const featured = document.querySelector('#research-featured');
  const highlight = entries.find(entry => entry.featured);
  if (highlight) {
    featured.replaceChildren(card(highlight));
    featured.closest('aside').hidden = false;
  }
  const search = document.querySelector('#research-search');
  const domain = document.querySelector('#research-category');
  const kind = document.querySelector('#research-kind');
  const listing = document.querySelector('#research-listing');
  const count = document.querySelector('#research-count');
  const form = document.querySelector('#research-filters');
  const reset = form.querySelector('[type="reset"]');
  const empty = document.querySelector('#research-no-results');
  listing.replaceChildren();
  for (const [key, [label]] of Object.entries(domains)) domain.add(new Option(label, key));
  for (const [key, [label]] of Object.entries(kinds)) kind.add(new Option(label, key));
  const subsections = Object.entries(kinds).map(([key, [heading]]) => {
    const block = element('section', null, 'research-kind');
    block.id = `research-${key}`;
    const label = element('h3', heading);
    label.id = `${block.id}-heading`;
    block.setAttribute('aria-labelledby', label.id);
    const items = element('div', null, 'research-grid');
    block.append(label, items);
    listing.append(block);
    return { key, block, items };
  });

  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const active = Boolean(query || domain.value || kind.value);
    const selected = entries.filter(entry => (!domain.value || entry.domain === domain.value) && (!kind.value || entry.kind === kind.value) &&
      [entry.title, entry.summary, entry.author, entry.status, entry.technologies, domains[entry.domain][0]]
        .some(value => String(value ?? '').toLocaleLowerCase().includes(query)))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    count.textContent = `${selected.length} ${selected.length === 1 ? 'entry' : 'entries'}`;
    reset.hidden = !active;
    empty.hidden = selected.length > 0;
    empty.textContent = active ? 'No matches. Try another topic or clear the filters.' : 'No entries have been published yet.';
    for (const { key, block, items } of subsections) {
      const rows = selected.filter(entry => entry.kind === key);
      block.hidden = rows.length === 0;
      items.replaceChildren(...rows.map(entry => card(entry)));
    }
  }

  for (const node of document.querySelectorAll('[data-related-domain]')) {
    node.addEventListener('click', () => {
      search.value = kind.value = '';
      domain.value = node.dataset.relatedDomain;
      render();
      domain.focus({ preventScroll: true });
    });
  }
  form.hidden = false;
  form.addEventListener('input', render);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    if (document.activeElement === reset) search.focus({ preventScroll: true });
    render();
  }));
  const lab = document.querySelector('[data-research-lab]');
  lab.hidden = false;
  lab.addEventListener('click', () => {
    search.value = domain.value = '';
    kind.value = 'experiment';
    render();
    kind.focus({ preventScroll: true });
  });
  render();
}

function animateResearchSections() {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches || target.contains(document.activeElement)) continue;
      target.animate([
        { opacity: 0.65, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 570, easing: 'cubic-bezier(.19, 1, .22, 1)' });
    }
  }, { threshold: 0.12 });
  for (const section of document.querySelectorAll('[data-research-reveal]')) observer.observe(section);
}

// Deliberately use text nodes and a small Markdown subset. Raw HTML is displayed as text.
function markdown(root, value) {
  const lines = value.split(/\r?\n/);
  let row = 0;
  function inline(node, source) {
    let previous = 0;
    for (const match of source.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
      node.append(source.slice(previous, match.index));
      if (match[1]) node.append(element('code', match[1]));
      else if (match[2]) node.append(element('strong', match[2]));
      else {
        const url = urlFor(match[4]);
        node.append(url ? link(url, match[3]) : document.createTextNode(match[0]));
      }
      previous = match.index + match[0].length;
    }
    node.append(source.slice(previous));
    return node;
  }
  const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
  while (row < lines.length) {
    const line = lines[row++];
    if (!line.trim()) continue;
    if (line.startsWith('```')) {
      const content = [];
      while (row < lines.length && !lines[row].startsWith('```')) content.push(lines[row++]);
      row += 1;
      const pre = element('pre');
      pre.tabIndex = 0;
      pre.append(element('code', content.join('\n')));
      root.append(pre);
    } else if (/^#{1,6}\s/.test(line)) {
      root.append(inline(element('h3'), line.replace(/^#+\s+/, '')));
    } else if (line.includes('|') && lines[row]?.includes('|') && cells(lines[row]).every(cell => /^:?-{3,}:?$/.test(cell))) {
      row += 1;
      const table = element('table');
      const wrap = element('div', null, 'research-table');
      wrap.tabIndex = 0;
      const headings = cells(line);
      const header = table.createTHead().insertRow();
      for (const value of headings) {
        const th = inline(element('th'), value);
        th.scope = 'col';
        header.append(th);
      }
      const body = table.createTBody();
      while (lines[row]?.includes('|') && cells(lines[row]).length === headings.length) {
        const target = body.insertRow();
        for (const value of cells(lines[row++])) inline(target.insertCell(), value);
      }
      wrap.append(table);
      root.append(wrap);
    } else if (/^(?:[-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\d/.test(line);
      const pattern = ordered ? /^\d+\.\s+/ : /^[-*]\s+/;
      const items = element(ordered ? 'ol' : 'ul');
      items.append(inline(element('li'), line.replace(pattern, '')));
      while (pattern.test(lines[row] || '')) items.append(inline(element('li'), lines[row++].replace(pattern, '')));
      root.append(items);
    } else {
      const paragraph = [line];
      while (lines[row]?.trim() && !/^(?:```|#{1,6}\s|[-*]\s|\d+\.\s)/.test(lines[row]) && !lines[row].includes('|')) paragraph.push(lines[row++]);
      root.append(inline(element('p'), paragraph.join(' ')));
    }
  }
}

function section(parent, heading) {
  const node = element('section', null, 'research-article-section');
  node.append(element('h2', heading));
  parent.append(node);
  return node;
}

function detail(root, entries) {
  const slug = root.dataset.slug || new URL(location.href).searchParams.get('slug');
  const entry = entries.find(item => item.slug === slug);
  const article = root.querySelector('article');
  const meta = root.querySelector('[data-research-meta]');
  const robots = document.querySelector('meta[name="robots"]');
  if (!entry) {
    meta.replaceChildren();
    article.replaceChildren();
    document.getElementById('portfolio-seo-schema')?.remove();
    root.querySelector('h1').textContent = 'Research Entry Unavailable';
    root.querySelector('[data-research-summary]').textContent = 'This entry may have been moved or withdrawn.';
    robots.content = 'noindex, follow';
    return;
  }
  if (!root.dataset.slug && indexedResearchSlugs.has(entry.slug)) {
    location.replace(itemURL(entry) + location.hash);
    return;
  }
  const fieldNote = article.querySelector('[data-risk-field-note]');
  article.replaceChildren();
  meta.replaceChildren();
  root.dataset.domain = entry.domain;
  root.querySelector('h1').textContent = entry.title;
  root.querySelector('[data-research-summary]').textContent = entry.summary;
  meta.append(element('span', entry.status, 'research-status'), element('span', domains[entry.domain][0]), element('span', entry.author));
  if (entry.date) meta.append(dateNode(entry.date));
  const minutes = readingMinutes(entry);
  if (minutes) meta.append(element('span', `${minutes} min read`));
  if (entry.status === 'Concept') article.append(element('p', 'Proposed research initiative. Findings will be added when available.', 'research-concept-note'));
  if (fieldNote) article.append(fieldNote);
  const cover = entry.cover?.[0] && image(entry.cover[0]);
  if (cover) article.append(cover);
  for (const [field, label] of Object.entries(sections)) {
    if (entry[field]) markdown(section(article, label), entry[field]);
  }
  if (entry.technologies) section(article, 'Technologies and Tools').append(element('p', entry.technologies));
  if (entry.tables?.length) section(article, 'Data Tables').append(...entry.tables.map(renderDataTable));
  for (const [field, label] of [['diagrams', 'Architecture Diagrams'], ['gallery', 'Photographs and Screenshots']]) {
    if (!entry[field]?.length) continue;
    const grid = element('div', null, 'research-gallery');
    for (const item of entry[field]) {
      const photo = image(item);
      if (!photo) continue;
      const figure = element('figure');
      figure.append(photo, element('figcaption', item.label));
      grid.append(figure);
    }
    section(article, label).append(grid);
  }
  for (const [field, label] of [['references', 'References'], ['attachments', 'Downloads'], ['externalLinks', 'External Project Links']]) {
    if (!entry[field]?.length) continue;
    const list = element('ul');
    for (const item of entry[field]) {
      const url = urlFor(item.url);
      if (!url) continue;
      const row = element('li');
      row.append(link(url, item.label));
      list.append(row);
    }
    section(article, label).append(list);
  }
  const related = entries.filter(item => item.slug !== entry.slug && (item.domain === entry.domain || item.kind === entry.kind))
    .sort((a, b) => Number(b.domain === entry.domain) - Number(a.domain === entry.domain)).slice(0, 3);
  if (related.length) {
    const grid = element('div', null, 'research-grid');
    grid.append(...related.map(item => card(item, true)));
    section(root, 'Related Research').append(grid);
  }
  const canonical = `${site}${itemURL(entry)}`;
  document.title = `${entry.seoTitle || entry.title} | Henry Anda`;
  document.querySelector('meta[name="description"]').content = entry.seoDescription || entry.summary;
  const canonicalLink = document.querySelector('link[rel="canonical"]') || element('link');
  canonicalLink.rel = 'canonical';
  canonicalLink.href = canonical;
  if (!canonicalLink.isConnected) document.head.append(canonicalLink);
  const data = document.getElementById('portfolio-seo-schema') || element('script');
  data.id = 'portfolio-seo-schema';
  data.type = 'application/ld+json';
  data.textContent = JSON.stringify(researchStructuredData(entry, canonical));
  if (!data.isConnected) document.head.append(data);
}

const domainsRoot = document.querySelector('#research-domains');
const detailRoot = document.querySelector('[data-research-entry]');
const homeRoot = document.querySelector('#research-home-featured');
try {
  const entries = await loadEntries();
  if (domainsRoot) {
    buildDomains(domainsRoot);
    hub(entries);
  }
  if (detailRoot) detail(detailRoot, entries);
  if (homeRoot) {
    const featured = entries.filter(entry => entry.featured).slice(0, 3);
    homeRoot.replaceChildren(...featured.map(entry => card(entry, true)));
    homeRoot.hidden = featured.length === 0;
  }
} catch {
  const message = document.querySelector('[data-research-error]');
  if (message) { message.textContent = 'Research entries are temporarily unavailable.'; message.hidden = false; }
}
if (domainsRoot) animateResearchSections();
