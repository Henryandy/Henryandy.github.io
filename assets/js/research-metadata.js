const site = 'https://henryanda.com/';

export function researchStructuredData(entry, canonical) {
  const article = ['publication', 'note'].includes(entry.kind) && entry.status === 'Published';
  const author = { '@type': 'Person', name: entry.author || 'Henry Anda' };
  if (author.name === 'Henry Anda') author.url = site;
  return {
    '@context': 'https://schema.org', '@type': article ? 'Article' : 'CreativeWork',
    name: entry.title, ...(article ? { headline: entry.title } : {}),
    description: entry.summary, url: canonical, mainEntityOfPage: canonical,
    author, creativeWorkStatus: entry.status,
    ...(article && /^\d{4}-\d{2}-\d{2}$/.test(entry.date ?? '') ? { datePublished: entry.date } : {})
  };
}
