import { brotliDecompressSync } from 'node:zlib';

const KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ',
  'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS',
  'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc',
  'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop',
  'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];
const HEADER_SIZE = 48;
const ARBITRARY_TAG = 63;

function readBase128(buf, pos) {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    const byte = buf[pos + i];
    value = value * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) return { value, next: pos + i + 1 };
  }
  throw new Error('invalid UIntBase128');
}

function readEntry(buf, pos) {
  const flags = buf[pos];
  let next = pos + 1;
  let tag = KNOWN_TAGS[flags & 0x3f];
  if ((flags & 0x3f) === ARBITRARY_TAG) {
    tag = buf.toString('latin1', next, next + 4);
    next += 4;
  }
  const original = readBase128(buf, next);
  next = original.next;
  const version = flags >> 6;
  const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
  let length = original.value;
  if (transformed) {
    const transformLength = readBase128(buf, next);
    next = transformLength.next;
    length = transformLength.value;
  }
  return { entry: { tag, length }, next };
}

function readDirectory(buf, numTables) {
  const entries = [];
  let pos = HEADER_SIZE;
  for (let i = 0; i < numTables; i++) {
    const read = readEntry(buf, pos);
    entries.push(read.entry);
    pos = read.next;
  }
  return { entries, dataStart: pos };
}

function tableBytes(tables, entries, tag) {
  let offset = 0;
  for (const entry of entries) {
    if (entry.tag === tag) return tables.subarray(offset, offset + entry.length);
    offset += entry.length;
  }
  throw new Error(`no ${tag} table`);
}

function readSubtables(cmap) {
  const count = cmap.readUInt16BE(2);
  return Array.from({ length: count }, (_, i) => ({
    platform: cmap.readUInt16BE(4 + i * 8),
    encoding: cmap.readUInt16BE(6 + i * 8),
    offset: cmap.readUInt32BE(8 + i * 8),
  }));
}

function pickSubtable(cmap) {
  const subtables = readSubtables(cmap);
  const formatOf = (sub) => cmap.readUInt16BE(sub.offset);
  return subtables.find((s) => s.platform === 3 && s.encoding === 10 && formatOf(s) === 12)
    ?? subtables.find((s) => s.platform === 3 && s.encoding === 1 && formatOf(s) === 4)
    ?? subtables.find((s) => s.platform === 0);
}

function format12(t, at) {
  const out = new Set();
  const groups = t.readUInt32BE(at + 12);
  for (let g = 0; g < groups; g++) {
    const p = at + 16 + g * 12;
    const start = t.readUInt32BE(p);
    const end = t.readUInt32BE(p + 4);
    const glyph = t.readUInt32BE(p + 8);
    for (let c = start; c <= end; c++) if (glyph + c - start !== 0) out.add(c);
  }
  return out;
}

function segmentGlyph(t, rangeAt, offset, delta, c, start) {
  if (offset === 0) return (c + delta) & 0xffff;
  const glyph = t.readUInt16BE(rangeAt + offset + 2 * (c - start));
  return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
}

function format4(t, at) {
  const out = new Set();
  const segs = t.readUInt16BE(at + 6) / 2;
  const endAt = at + 14;
  const startAt = endAt + segs * 2 + 2;
  const deltaAt = startAt + segs * 2;
  const rangeAt = deltaAt + segs * 2;
  for (let s = 0; s < segs; s++) {
    const end = t.readUInt16BE(endAt + s * 2);
    const start = t.readUInt16BE(startAt + s * 2);
    const delta = t.readInt16BE(deltaAt + s * 2);
    const offset = t.readUInt16BE(rangeAt + s * 2);
    for (let c = start; c <= end; c++) {
      if (segmentGlyph(t, rangeAt + s * 2, offset, delta, c, start) !== 0) out.add(c);
    }
  }
  return out;
}

function mappedCodepoints(cmap) {
  const sub = pickSubtable(cmap);
  if (!sub) throw new Error('no supported cmap subtable');
  const format = cmap.readUInt16BE(sub.offset);
  if (format === 12) return format12(cmap, sub.offset);
  if (format === 4) return format4(cmap, sub.offset);
  throw new Error(`unsupported cmap format ${format}`);
}

export function codepoints(buffer) {
  const buf = Buffer.from(buffer);
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a woff2 file');
  const { entries, dataStart } = readDirectory(buf, buf.readUInt16BE(12));
  const compressed = buf.subarray(dataStart, dataStart + buf.readUInt32BE(20));
  const tables = brotliDecompressSync(compressed);
  return mappedCodepoints(tableBytes(tables, entries, 'cmap'));
}
