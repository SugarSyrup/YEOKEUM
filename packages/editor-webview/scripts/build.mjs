// 에디터를 HTML 하나로 묶는다. 앱은 문자열로 싣고, dist/editor.html은 브라우저에서 확인할 때 쓴다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const result = await build({
  root,
  logLevel: 'warn',
  build: {
    write: false,
    target: ['es2020', 'safari15'],
    lib: { entry: 'src/main.ts', formats: ['iife'], name: 'YeokeumEditor' },
  },
});

const files = [result].flat().flatMap(({ output }) => output);
const script = files.find(({ type }) => type === 'chunk').code.replaceAll('</script', '<\\/script');
const styles = files
  .filter(({ fileName }) => fileName.endsWith('.css'))
  .map(({ source }) => source)
  .join('\n');

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>${styles}</style>
</head>
<body>
<div id="editor"></div>
<script>${script}</script>
</body>
</html>
`;

mkdirSync(`${root}/dist`, { recursive: true });
writeFileSync(`${root}/dist/editor.html`, html);
writeFileSync(`${root}/dist/html.js`, `export const editorHtml = ${JSON.stringify(html)};\n`);
console.log(`dist/html.js ${(html.length / 1024).toFixed(0)}KB`);
