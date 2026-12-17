// Apply the house spelling only to editorial fields, never to links, slugs or IDs.
const copyFields = new Set([
  'title',
  'name',
  'text',
  'description',
  'excerpt',
  'details',
  'label',
  'alt',
  'imageAlt',
  'coverAlt',
  'seoTitle',
  'seoDescription',
  'catalogSeoTitle',
  'catalogSeoDescription',
  'catalogIntro',
  'catalogHeading',
  'catalogSteps',
  'catalogText',
  'catalogCta',
  'geography',
  'intro',
  'advice',
  'note',
  'scope',
  'steps',
  'question',
  'answer',
  'ctaTitle',
  'ctaLabel',
  'ctaText',
  'objectType',
  'task',
  'solution',
  'result',
  'workContract',
  'workVisit',
  'workWarranty',
]);

export function parsePublicCopy<T>(json: string): T {
  return JSON.parse(json, (key, value) => {
    if (typeof value !== 'string' || !copyFields.has(key)) return value;
    return value.replace(/(?<![\p{L}\p{N}_])Кемеров(?:а|е|у|ом)(?![\p{L}\p{N}_])/giu, 'Кемерово');
  });
}
