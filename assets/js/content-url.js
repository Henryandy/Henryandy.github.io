const contentOrigin = document.documentElement.dataset.contentOrigin || location.origin;

export function contentURL(path) {
  const url = new URL(path, contentOrigin);
  if (url.origin !== contentOrigin) throw new Error('Unexpected portfolio content origin.');
  return url;
}
