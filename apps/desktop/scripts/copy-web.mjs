import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

cpSync(
  fileURLToPath(new URL('../../web/dist', import.meta.url)),
  fileURLToPath(new URL('../dist/web', import.meta.url)),
  { recursive: true },
);
