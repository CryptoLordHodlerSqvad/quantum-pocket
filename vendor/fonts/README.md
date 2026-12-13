# Vendored fonts

Three families under the SIL Open Font License 1.1 (each folder holds its `OFL.txt`), subset and converted to
woff2 for the game (#372). No CDN: the files are served from this folder and precached by the service worker.

| Folder | Family, version | Files (weight) | Draws |
|---|---|---|---|
| `newsreader-1.003/` | Newsreader 1.003, Production Type | 400, 600, italic 400, at optical size 16 | titles and text |
| `ibm-plex-mono-2.3/` | IBM Plex Mono 2.3, IBM | 500, 600 | labels, years, sources |
| `caveat-2.000/` | Caveat 2.000, Impallari Type | 500, 600 | handwritten notes only |

Sources: the `ofl/newsreader`, `ofl/ibmplexmono` and `ofl/caveat` folders of
https://github.com/google/fonts at commit 97b86ff (main on 13/12/2026), files `Newsreader[opsz,wght].ttf`,
`Newsreader-Italic[opsz,wght].ttf`, `IBMPlexMono-Medium.ttf`, `IBMPlexMono-SemiBold.ttf`, `Caveat[wght].ttf`.
SHA-256 of the downloads:

```
0bdb6b660482d31531b3945849fba5916b3ef8695da7024a9e6b9ee3c4157988  Caveat[wght].ttf
a9b4c49bb299e05b5f6c481e7fb5e78943d2793249a0c8874ab574a2d1ea6755  IBMPlexMono-Medium.ttf
d3c38e55c78f5b0f28009fddba4834ec503278936a5986032424c9bd2d23aa46  IBMPlexMono-SemiBold.ttf
796668611f80b64d5adf182fde3b6f29ed83b4e7cbec7b96937e84ac01364792  Newsreader-Italic[opsz,wght].ttf
8a08d13f8a6c0d51be379a60af84f945f65369a67e509ee3c3bdcc421254d7c1  Newsreader[opsz,wght].ttf
```

The subset keeps Basic Latin, Latin-1 (Italian accents, « », ·, °, ×), ħ, the Greek letters, the general
punctuation, super- and subscripts and the maths symbols that `i18n/` and `data/` use. A glyph a family does not
have (Newsreader and Caveat have no Greek; ✓ is in none) falls back to the next font of the stack on purpose;
`tests/unit/fonts.test.js` lists them.

To rebuild, with fonttools 4.69.1 and brotli (`uv tool install fonttools --with brotli`), the five downloads in
`$src` and the output folder in `$out`; the result is byte for byte the same:

```bash
set -e
export SOURCE_DATE_EPOCH=1797120000
tmp=$(mktemp -d)
U="U+0020-007E,U+00A0-00FF,U+0127,U+0304,U+0391-03A9,U+03B1-03C9,U+03D1,U+2009,U+2011,U+2013-2014,U+2018-201D,U+2026,U+202F,U+2032,U+2070-209C,U+2192,U+2202,U+2212,U+221A,U+221D,U+2264-2265,U+27E8-27E9,U+2713"
F=kern,liga,clig,calt,ccmp,locl,mark,mkmk,onum,lnum,tnum,frac,sups,subs
fonttools varLib.instancer -q "$src/Newsreader[opsz,wght].ttf" opsz=16 wght=400 -o $tmp/newsreader-400.ttf
fonttools varLib.instancer -q "$src/Newsreader[opsz,wght].ttf" opsz=16 wght=600 -o $tmp/newsreader-600.ttf
fonttools varLib.instancer -q "$src/Newsreader-Italic[opsz,wght].ttf" opsz=16 wght=400 -o $tmp/newsreader-italic-400.ttf
fonttools varLib.instancer -q "$src/Caveat[wght].ttf" wght=500 -o $tmp/caveat-500.ttf
fonttools varLib.instancer -q "$src/Caveat[wght].ttf" wght=600 -o $tmp/caveat-600.ttf
cp "$src/IBMPlexMono-Medium.ttf" $tmp/ibm-plex-mono-500.ttf
cp "$src/IBMPlexMono-SemiBold.ttf" $tmp/ibm-plex-mono-600.ttf
for f in $tmp/ibm-plex-mono-*.ttf; do
  fonttools_python=$(head -1 "$(command -v pyftsubset)" | sed 's/^#!//')
  "$fonttools_python" -I -c 'import sys; from fontTools.ttLib import TTFont; f = TTFont(sys.argv[1])
for r in f["name"].names:
    if r.nameID in (1, 3, 4, 6, 16, 17, 21): r.string = r.toUnicode().replace("IBM Plex Mono", "QP Mono").replace("IBMPlexMono", "QPMono")
f.save(sys.argv[1])' "$f"
done
for f in $tmp/*.ttf; do
  case $f in *caveat*) f_=${F/calt,/};; *) f_=$F;; esac
  pyftsubset "$f" --unicodes="$U" --layout-features=$f_ --no-hinting --desubroutinize --flavor=woff2 --output-file="$out/$(basename "$f" .ttf).woff2"
done
```

Then move each woff2 into its family's folder.

IBM Plex Mono carries the Reserved Font Name "Plex" (see its `OFL.txt`): under OFL condition 3 a subset is a
Modified Version and may not use that name, so the step above renames the family in the font's name table to
`QP Mono` and the game declares it under that name. Copyright (name 0) and trademark (name 7) notices stay as they
are. Newsreader and Caveat declare no Reserved Font Name and keep theirs.

Caveat drops its contextual alternates (`calt`): they cost 43.5 KB of its 100.6 KB (now 28,408 and 28,664 bytes),
and side by side at 13, 17 and 20 px, the sizes of the pencil notes, the notes read the same with and without them.
