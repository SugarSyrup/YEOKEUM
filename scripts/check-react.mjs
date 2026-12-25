// 같은 앱에 React가 두 버전 들어가면 실행 오류가 나므로 잠금 파일에서 확인한다.
import { readFileSync } from 'node:fs';

const lockfile = readFileSync(new URL('../pnpm-lock.yaml', import.meta.url), 'utf8');
let failed = false;

for (const name of ['react', 'react-dom']) {
  const versions = new Set(
    [...lockfile.matchAll(new RegExp(`^  ${name}@([^:(]+)`, 'gm'))].map((match) => match[1]),
  );

  if (versions.size === 1) {
    console.log(`${name}: ${[...versions][0]}`);
  } else {
    failed = true;
    console.error(`${name}은 한 버전이어야 합니다. 찾은 버전: ${[...versions].join(', ') || '없음'}`);
  }
}

if (failed) process.exit(1);
