import { contentURL } from './content-url.js';

const buttons = [...document.querySelectorAll('.filter-bar button')];
const grid = document.getElementById('projectGrid');
const cards = new Map([...grid.querySelectorAll('[data-project]')].map(card => [card.dataset.project,card]));
const template = cards.values().next().value.cloneNode(true);
const status = document.getElementById('projectCount');
const requestedAnchor = location.hash.slice(1);
const initialTarget = document.getElementById(requestedAnchor);

function selectFilter(button, announce = true) {
  buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  let count = 0;
  for (const card of cards.values()) {
    card.hidden = button.dataset.filter !== 'all' && button.dataset.filter !== card.dataset.category;
    if (!card.hidden) count += 1;
  }
  if (announce) status.textContent = `${count} ${count === 1 ? 'project' : 'projects'} shown`;
}

function setProjectImage(card, url) {
  if (!url?.startsWith('https://')) return;
  const original = card.querySelector('.project-image');
  const figure = document.createElement('figure');
  figure.className = 'project-image';
  const image = document.createElement('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => {
    if (original) figure.replaceWith(original);
    else figure.remove();
  }, { once: true });
  image.src = url;
  figure.append(image);
  if (original) original.replaceWith(figure);
  else card.prepend(figure);
}

buttons.forEach(button => button.addEventListener('click', () => selectFilter(button)));

try {
  const response = await fetch(contentURL('/.netlify/functions/portfolio-projects'), { credentials: 'omit' });
  if (response.ok) {
    for (const project of await response.json()) {
      let card = cards.get(project.id);
      if (!card) {
        card = template.cloneNode(true);
        card.id = 'project-' + project.id;
        card.dataset.project = project.id;
        card.querySelector('.project-image')?.remove();
        cards.set(project.id,card);
        grid.append(card);
      }
      card.dataset.category = project.category;
      setProjectImage(card, project.imageUrl);
      card.querySelector('.tag').textContent = project.tag;
      card.querySelectorAll('[data-field]').forEach(field => {
        field.textContent = project[field.dataset.field];
      });
      const details = card.querySelector('details');
      const list = details.querySelector('dl');
      list.replaceChildren();
      for (const [key, label] of [['challenge', 'Challenge'], ['delivery', 'What I Delivered'], ['outcome', 'Outcome']]) {
        if (!project[key]) continue;
        const title = document.createElement('dt');
        const text = document.createElement('dd');
        title.textContent = label;
        text.textContent = project[key];
        list.append(title, text);
      }
      details.hidden = list.childElementCount === 0;
    }
    selectFilter(buttons.find(button=>button.getAttribute('aria-pressed') === 'true') ?? buttons[0], false);
    if (!initialTarget && requestedAnchor.startsWith('project-') && location.hash.slice(1) === requestedAnchor) {
      document.getElementById(requestedAnchor)?.scrollIntoView({behavior:'instant'});
    }
  }
} catch {
  // The original cards are available when the content service is unreachable.
}
