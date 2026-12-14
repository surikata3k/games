// Flag SVGs from the flag-icons package (MIT licence), bundled with the site.
const flagUrls = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
});

export function flagUrl(code: string): string {
  return flagUrls[`/node_modules/flag-icons/flags/4x3/${code}.svg`] ?? '';
}
