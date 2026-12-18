import { contentURL } from './content-url.js';
import { animatePortfolioCards } from './portfolio-motion.js?v=2';

const grid = document.querySelector('.expertise-grid');
const rail = document.getElementById('expertise-shortcut-list');
const cards = new Map([...grid.querySelectorAll('.service-card')].map(card => [card.id, card]));
const links = new Map([...rail.querySelectorAll('a')].map(link => [link.hash.slice(1), link]));
const cardTemplate = cards.values().next().value.cloneNode(true);
const requestedAnchor = location.hash.slice(1);
const initialTarget = document.getElementById(requestedAnchor);
let motion = 'rise';

try {
  const response = await fetch(contentURL('/.netlify/functions/portfolio-profile'), { credentials: 'omit' });
  if (response.ok) {
    const content = await response.json();
    if (content.presentation) {
      const settings = content.presentation;
      motion = settings.motion;
      for (const field of document.querySelectorAll('[data-presentation]')) {
        field.textContent = settings[field.dataset.presentation];
      }
      document.querySelectorAll('.timeline-item').forEach((item, index) => {
        item.querySelector('h3').textContent = settings.steps[index].title;
        item.querySelector('p').textContent = settings.steps[index].description;
      });
      const email = document.querySelector('[data-contact-link="email"]');
      email.href = 'mailto:' + settings.contactEmail;
      email.querySelector('span').textContent = settings.contactEmail;
      const phone = document.querySelector('[data-contact-link="phone"]');
      phone.href = 'tel:' + settings.contactPhone.replace(/[^+\d]/g, '');
      phone.querySelector('span').textContent = settings.contactPhone;
    }
    document.getElementById('expertise-heading').textContent = content.heading;
    document.getElementById('expertise-intro').textContent = content.intro;
    for (const area of content.areas) {
      const id = 'expertise-' + area.id;
      let card = cards.get(id);
      let link = links.get(id);
      if (!card) {
        card = cardTemplate.cloneNode(true);
        card.id = id;
        cards.set(id, card);
        grid.append(card);
      }
      if (!link) {
        const entry = document.createElement('li');
        link = document.createElement('a');
        link.href = '#' + id;
        entry.append(link);
        rail.append(entry);
      }
      card.querySelector('i').className = 'fas fa-' + area.icon;
      card.querySelector('h3').textContent = area.title;
      card.querySelector('p').textContent = area.description;
      link.textContent = area.title;
    }
    const portrait = document.querySelector('.profile-frame img');
    if (content.portrait) {
      const replacement = new Image();
      const src = contentURL(content.portrait);
      replacement.onload = () => { portrait.src = src; };
      replacement.src = src;
    }
    rail.dispatchEvent(new Event('expertise-updated'));
    if (!initialTarget && requestedAnchor.startsWith('expertise-') && location.hash.slice(1) === requestedAnchor) {
      document.getElementById(requestedAnchor)?.scrollIntoView({ behavior: 'instant' });
    }
  }
} catch {
  // The original portrait and expertise remain usable if the content service is unavailable.
}

animatePortfolioCards(motion);
