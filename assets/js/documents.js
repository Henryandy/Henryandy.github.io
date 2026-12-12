import { contentURL } from './content-url.js';

const endpoint = '/.netlify/functions/portfolio-documents';
const webCV = document.getElementById('web-cv');
const credentials = document.getElementById('certificate-list');
const dialog = document.getElementById('certificate-dialog');
const disclosure = document.getElementById('certificate-disclosure');
const certificateCount = document.getElementById('certificate-count');

function openLinkedCertificates() {
  if (disclosure && location.hash === '#certificate-disclosure') disclosure.open = true;
}

if (disclosure) {
  openLinkedCertificates();
  window.addEventListener('hashchange', openLinkedCertificates);
}

function cvEntry(line, field) {
  const item = document.createElement('li');
  const parts = line.includes(' | ') ? line.split(' | ') : line.split(' · ');
  if (field === 'expertise' || parts.length < 2) {
    item.textContent = line;
    return item;
  }

  const [heading, ...rest] = parts;
  const title = document.createElement('strong');
  title.textContent = heading;
  item.append(title);
  let [context, ...details] = rest;
  if (field === 'experience' && details.length === 0) {
    const split = context.indexOf('. ');
    if (split !== -1) {
      details = [context.slice(split + 2)];
      context = context.slice(0, split);
    }
  }
  const secondary = document.createElement('span');
  if (field === 'projects' && details.length === 0) secondary.className = 'cv-entry-detail';
  secondary.textContent = context;
  item.append(secondary);
  if (details.length) {
    const detail = document.createElement('span');
    detail.className = 'cv-entry-detail';
    detail.textContent = details.join(' · ');
    item.append(detail);
  }
  return item;
}

function fillCV(cv) {
  for (const field of webCV.querySelectorAll('[data-cv-field]')) {
    const text = cv[field.dataset.cvField] || '';
    if (field.tagName === 'UL') {
      const entries = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      field.replaceChildren(...entries.map(line => cvEntry(line, field.dataset.cvField)));
      const section = field.closest('section');
      section.hidden = entries.length === 0;
      webCV.querySelector(`.cv-jump a[href="#${section.id}"]`).hidden = section.hidden;
    } else {
      field.textContent = text;
    }
  }
  webCV.querySelector('.cv-body').hidden = false;
  const jump = webCV.querySelector('.cv-jump');
  jump.hidden = !jump.querySelector('a:not([hidden])');
  document.getElementById('cv-message').hidden = true;
  if (location.hash.startsWith('#cv-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
}

if (dialog) {
  const stage = dialog.querySelector('.certificate-image-stage');
  const toggle = dialog.querySelector('#certificate-zoom');
  toggle.addEventListener('click', () => {
    const zoomed = stage.classList.toggle('is-zoomed');
    toggle.textContent = zoomed ? 'Fit to View' : 'Zoom In';
    if (zoomed) stage.focus();
  });
  dialog.addEventListener('close', () => {
    stage.classList.remove('is-zoomed');
    toggle.textContent = 'Zoom In';
    stage.scrollTo(0, 0);
  });
}

function showPreview(item) {
  dialog.querySelector('h2').textContent = item.title;
  dialog.querySelector('.certificate-preview-meta').textContent = [item.issuer, item.year, 'Redacted Preview'].filter(Boolean).join(' · ');
  const image = dialog.querySelector('img');
  image.alt = 'Full-page redacted certificate preview for ' + item.title;
  image.src = contentURL(item.preview);
  dialog.showModal();
}

function showCertificateMessage(message) {
  const item = document.createElement('li');
  item.className = 'certificate-message';
  item.setAttribute('role', 'status');
  item.textContent = message;
  credentials.replaceChildren(item);
}

function fillCertificates(items) {
  if (!items.length) {
    showCertificateMessage('Certificate previews are currently unavailable.');
    return;
  }
  if (certificateCount) {
    certificateCount.textContent = items.length === 1 ? '1 certificate' : items.length + ' certificates';
    certificateCount.hidden = false;
  }
  credentials.replaceChildren();
  for (const item of items) {
    const entry = document.createElement('li');
    entry.className = 'certificate-entry';
    const copy = document.createElement('div');
    copy.className = 'certificate-entry__copy';
    const name = document.createElement('h4');
    name.textContent = item.title;
    const meta = document.createElement('p');
    meta.textContent = [item.issuer, item.year].filter(Boolean).join(' · ');
    copy.append(name, meta);
    if (item.description) {
      const description = document.createElement('p');
      description.textContent = item.description;
      copy.append(description);
    }
    entry.append(copy);
    const actions = document.createElement('div');
    actions.className = 'certificate-entry__actions';
    if (item.preview) {
      const view = document.createElement('button');
      view.type = 'button';
      view.textContent = 'View Preview';
      view.setAttribute('aria-label', 'View preview of ' + item.title);
      view.addEventListener('click', () => showPreview(item));
      actions.append(view);
    }
    if (item.verify) {
      const verify = document.createElement('a');
      verify.href = item.verify;
      verify.target = '_blank';
      verify.rel = 'noopener noreferrer';
      verify.textContent = 'Verify Credential';
      actions.append(verify);
    }
    if (actions.childElementCount) entry.append(actions);
    credentials.append(entry);
  }
}

if (webCV || credentials) {
  try {
    const response = await fetch(contentURL(endpoint), { credentials: 'omit' });
    if (!response.ok) throw new Error('could not load documents');
    const documents = await response.json();
    if (webCV) fillCV(documents.cv);
    if (credentials) fillCertificates(documents.certificates);
  } catch {
    if (webCV) document.getElementById('cv-message').textContent = 'The CV is temporarily unavailable. Please contact Henry for a copy.';
    if (credentials) showCertificateMessage('Certificate previews are temporarily unavailable.');
  }
}
