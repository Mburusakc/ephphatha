// French typography for displayed copy: curly apostrophe, narrow no-break space before ? ! ; : » and after «.
// Same rules as redesign/src/lib/typo.js. Applied once, where the copy is defined; never to URLs or identifiers.
const NNBSP = ' ';

export function fr(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/'/g, '’')
    .replace(/ ([?!;:»])/g, NNBSP + '$1')
    .replace(/« /g, '«' + NNBSP);
}

// Keys that hold identifiers, links or values that must stay untouched.
const RAW_KEYS = new Set(['href', 'id', 'image', 'wa', 'icon', 'tone', 'status', 'value', 'key', 'phoneHref', 'url']);

export function frDeep(value) {
  if (typeof value === 'string') return fr(value);
  if (Array.isArray(value)) return value.map(frDeep);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, RAW_KEYS.has(k) ? v : frDeep(v)]));
  }
  return value;
}
