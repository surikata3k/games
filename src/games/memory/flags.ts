/**
 * Flags drawn as inline SVG from simple data, because flag emoji do not render
 * on Windows (they show two letters instead of a flag).
 */
type Flag =
  | { name: string; kind: 'h' | 'v'; colors: string[]; weights?: number[] }
  | { name: string; kind: 'disc'; bg: string; disc: string; cx?: number }
  | { name: string; kind: 'nordic'; bg: string; cross: string; inner?: string }
  | { name: string; kind: 'swiss' };

const W = 60;
const H = 40;

const FLAGS: Flag[] = [
  { name: 'France', kind: 'v', colors: ['#0055a4', '#ffffff', '#ef4135'] },
  { name: 'Italy', kind: 'v', colors: ['#009246', '#ffffff', '#ce2b37'] },
  { name: 'Ireland', kind: 'v', colors: ['#169b62', '#ffffff', '#ff883e'] },
  { name: 'Belgium', kind: 'v', colors: ['#000000', '#fdda24', '#ef3340'] },
  { name: 'Romania', kind: 'v', colors: ['#002b7f', '#fcd116', '#ce1126'] },
  { name: 'Mali', kind: 'v', colors: ['#14b53a', '#fcd116', '#ce1126'] },
  { name: 'Nigeria', kind: 'v', colors: ['#008751', '#ffffff', '#008751'] },
  { name: 'Guinea', kind: 'v', colors: ['#ce1126', '#fcd116', '#009460'] },
  { name: 'Peru', kind: 'v', colors: ['#d91023', '#ffffff', '#d91023'] },
  { name: 'Germany', kind: 'h', colors: ['#000000', '#dd0000', '#ffce00'] },
  { name: 'Netherlands', kind: 'h', colors: ['#ae1c28', '#ffffff', '#21468b'] },
  { name: 'Russia', kind: 'h', colors: ['#ffffff', '#0039a6', '#d52b1e'] },
  { name: 'Austria', kind: 'h', colors: ['#ed2939', '#ffffff', '#ed2939'] },
  { name: 'Hungary', kind: 'h', colors: ['#ce2939', '#ffffff', '#477050'] },
  { name: 'Bulgaria', kind: 'h', colors: ['#ffffff', '#00966e', '#d62612'] },
  { name: 'Estonia', kind: 'h', colors: ['#0072ce', '#000000', '#ffffff'] },
  { name: 'Lithuania', kind: 'h', colors: ['#fdb913', '#006a44', '#c1272d'] },
  { name: 'Luxembourg', kind: 'h', colors: ['#ed2939', '#ffffff', '#00a1de'] },
  { name: 'Sierra Leone', kind: 'h', colors: ['#1eb53a', '#ffffff', '#0072c6'] },
  { name: 'Gabon', kind: 'h', colors: ['#009e60', '#fcd116', '#3a75c4'] },
  { name: 'Yemen', kind: 'h', colors: ['#ce1126', '#ffffff', '#000000'] },
  { name: 'Armenia', kind: 'h', colors: ['#d90012', '#0033a0', '#f2a800'] },
  { name: 'Bolivia', kind: 'h', colors: ['#d52b1e', '#f9e300', '#007934'] },
  { name: 'Colombia', kind: 'h', colors: ['#fcd116', '#003893', '#ce1126'], weights: [2, 1, 1] },
  { name: 'Poland', kind: 'h', colors: ['#ffffff', '#dc143c'] },
  { name: 'Ukraine', kind: 'h', colors: ['#0057b7', '#ffd700'] },
  { name: 'Indonesia', kind: 'h', colors: ['#ff0000', '#ffffff'] },
  { name: 'Japan', kind: 'disc', bg: '#ffffff', disc: '#bc002d' },
  { name: 'Bangladesh', kind: 'disc', bg: '#006a4e', disc: '#f42a41', cx: 27 },
  { name: 'Palau', kind: 'disc', bg: '#0099ff', disc: '#ffde00', cx: 26 },
  { name: 'Sweden', kind: 'nordic', bg: '#006aa7', cross: '#fecc00' },
  { name: 'Denmark', kind: 'nordic', bg: '#c8102e', cross: '#ffffff' },
  { name: 'Finland', kind: 'nordic', bg: '#ffffff', cross: '#002f6c' },
  { name: 'Norway', kind: 'nordic', bg: '#ba0c2f', cross: '#ffffff', inner: '#00205b' },
  { name: 'Iceland', kind: 'nordic', bg: '#02529c', cross: '#ffffff', inner: '#dc1e35' },
  { name: 'Switzerland', kind: 'swiss' },
];

function draw(flag: Flag): string {
  switch (flag.kind) {
    case 'h':
    case 'v': {
      const weights = flag.weights ?? flag.colors.map(() => 1);
      const total = weights.reduce((a, b) => a + b, 0);
      let offset = 0;
      return flag.colors
        .map((c, i) => {
          const size = ((flag.kind === 'h' ? H : W) * weights[i]) / total;
          const rect =
            flag.kind === 'h'
              ? `<rect x="0" y="${offset}" width="${W}" height="${size + 0.5}" fill="${c}"/>`
              : `<rect x="${offset}" y="0" width="${size + 0.5}" height="${H}" fill="${c}"/>`;
          offset += size;
          return rect;
        })
        .join('');
    }
    case 'disc':
      return `<rect width="${W}" height="${H}" fill="${flag.bg}"/><circle cx="${flag.cx ?? W / 2}" cy="${H / 2}" r="12" fill="${flag.disc}"/>`;
    case 'nordic': {
      const cross = `<rect width="${W}" height="${H}" fill="${flag.bg}"/>
        <rect x="16" y="0" width="8" height="${H}" fill="${flag.cross}"/>
        <rect x="0" y="16" width="${W}" height="8" fill="${flag.cross}"/>`;
      const inner = flag.inner
        ? `<rect x="18" y="0" width="4" height="${H}" fill="${flag.inner}"/>
           <rect x="0" y="18" width="${W}" height="4" fill="${flag.inner}"/>`
        : '';
      return cross + inner;
    }
    case 'swiss':
      return `<rect width="${W}" height="${H}" fill="#da291c"/>
        <rect x="26" y="8" width="8" height="24" fill="#fff"/>
        <rect x="18" y="16" width="24" height="8" fill="#fff"/>`;
  }
}

export const flagItems = FLAGS.map((f) => ({
  label: f.name,
  html: `<svg class="flag" viewBox="0 0 ${W} ${H}" role="img" aria-label="${f.name}">${draw(f)}<rect width="${W}" height="${H}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/></svg><span class="flag-name">${f.name}</span>`,
}));
