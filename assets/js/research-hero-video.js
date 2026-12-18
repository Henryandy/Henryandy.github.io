const video = document.querySelector('#research-hero-video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const connection = navigator.connection;
let visible = false;
let unavailable = false;
let finished = false;

function updatePlayback() {
  const stillOnly = reducedMotion.matches || connection?.saveData || unavailable;
  if (stillOnly) {
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    return;
  }
  if (finished || video.ended || !visible || document.hidden) {
    video.pause();
    return;
  }
  if (!video.hasAttribute('src')) video.src = video.dataset.src;
  video.play().catch(error => {
    if (error.name === 'AbortError') return;
    unavailable = true;
    updatePlayback();
  });
}

video.addEventListener('ended', () => { finished = true; });
video.addEventListener('error', () => {
  unavailable = true;
  updatePlayback();
});
reducedMotion.addEventListener('change', updatePlayback);
connection?.addEventListener('change', updatePlayback);
document.addEventListener('visibilitychange', updatePlayback);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  });
  observer.observe(video);
} else {
  visible = true;
  updatePlayback();
}
