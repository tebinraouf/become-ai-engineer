# Vendored

`codemirror.js` is a minified bundle of [CodeMirror 6](https://codemirror.net) (MIT license, © Marijn Haverbeke and others):
`codemirror` 6.0.2, `@codemirror/view` 6.44.3, `@codemirror/lang-javascript`, `@codemirror/theme-one-dark`.

It's bundled so the Studio works offline with no `npm install`. To rebuild:

```bash
npm i codemirror @codemirror/lang-javascript @codemirror/theme-one-dark esbuild
# entry.js re-exports EditorView, basicSetup, keymap, Decoration, gutter, GutterMarker,
# EditorState, Prec, StateField, StateEffect, RangeSet, javascript, oneDark
npx esbuild entry.js --bundle --minify --format=iife --global-name=CM --outfile=codemirror.js
```
