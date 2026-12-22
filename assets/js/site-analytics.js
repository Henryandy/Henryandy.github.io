(() => {
  'use strict';

  const script = document.currentScript;
  const preview = script.dataset.preview === 'true';
  const id = script.dataset.measurementId;
  const configured = /^G-[A-Z0-9]{6,20}$/.test(id || '');
  const enabled = !preview && configured && location.hostname === script.dataset.hostname;
  const preference = 'site-analytics-preference-v1';
  const events = {
    contact_enquiry: 'generate_lead',
    privacy_sprint_enquiry: 'generate_lead',
    quote_request: 'generate_lead',
    privacy_assessment_completed: 'privacy_assessment_completed',
    rollout_plan_generated: 'rollout_plan_generated',
    hospital_checklist_print: 'hospital_checklist_print'
  };
  let active = false;

  function record(action) {
    if (!Object.hasOwn(events, action)) return;
    const payload = { name: events[action], action };
    if (preview) document.dispatchEvent(new CustomEvent('site-measurement', { detail: payload }));
    if (active) window.gtag('event', payload.name, { enquiry_action: action, send_to: id });
  }
  window.siteAnalytics = Object.freeze({ preview, record });
  if (!enabled && !(preview && configured)) return;

  function savedPreference() {
    try { return localStorage.getItem(preference); } catch { return null; }
  }

  function start() {
    if (!enabled || active) return;
    active = true;
    window[`ga-disable-${id}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    const page = new URL(location.pathname, location.origin);
    const params = new URLSearchParams(location.search);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const value = params.get(key);
      if (value && /^[a-z0-9_-]{1,48}$/i.test(value)) page.searchParams.set(key, value);
    }
    let referrer = '';
    try { referrer = new URL(document.referrer).origin; } catch { /* Direct visit. */ }
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      send_page_view: false, page_location: page.href, page_referrer: referrer
    });
    window.gtag('event', 'page_view', { send_to: id });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.append(tag);
  }

  const footer = document.querySelector('footer');
  if (!footer) return;
  const privacy = document.createElement('details');
  privacy.className = 'analytics-preferences';
  const summary = document.createElement('summary');
  summary.textContent = 'Analytics preferences';
  const explanation = document.createElement('p');
  explanation.textContent = 'Optional Google Analytics helps measure visits and successful actions. Your form entries and assessment answers are excluded.';
  const controls = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const choose = (label, choice) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      if (preview) {
        status.textContent = choice === 'allow' ? 'Preview only. No analytics data was sent.' : 'Analytics stays off in this preview.';
        return;
      }
      try { localStorage.setItem(preference, choice); } catch { /* Applies to this page. */ }
      if (choice === 'allow') start();
      else if (active) {
        active = false;
        window[`ga-disable-${id}`] = true;
        window.gtag('consent', 'update', { analytics_storage: 'denied' });
        location.reload();
      }
      status.textContent = choice === 'allow' ? 'Analytics is allowed.' : 'Analytics is off.';
    });
    return button;
  };
  controls.append(choose('Allow analytics', 'allow'), choose('Keep analytics off', 'off'));
  privacy.append(summary, explanation, controls, status);
  footer.append(privacy);
  if (savedPreference() === 'allow') start();
  status.textContent = preview ? 'Analytics is off in this preview.' : active ? 'Analytics is allowed.' : 'Analytics is off.';
})();
