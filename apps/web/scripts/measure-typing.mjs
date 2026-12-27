// 5만 자 문서에서 입력 지연을 잰다. 먼저 빌드해야 한다: pnpm --filter @yeokeum/web... build
// 사용: pnpm --filter @yeokeum/web measure
// Chrome이 다른 곳에 있으면 CHROME_PATH로 알려 준다.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';

const LIMIT_MS = 50;
const CHARACTERS = 50_000;
const KEYS = 60;
const KEY_INTERVAL_MS = 30;
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'error' });
const profile = mkdtempSync(join(tmpdir(), 'yeokeum-measure-'));
const chrome = spawn(
  chromePath,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1000,800', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

try {
  const debugUrl = await new Promise((resolve, reject) => {
    chrome.once('error', reject);
    chrome.once('exit', () => reject(new Error('Chrome이 시작하지 못했습니다.')));
    chrome.stderr.on('data', (data) => {
      const match = /ws:\/\/([^/]+)/.exec(String(data));
      if (match) resolve(`http://${match[1]}`);
    });
  });
  const targets = await (await fetch(`${debugUrl}/json`)).json();
  const socket = new WebSocket(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));

  let nextId = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!id) return;
    if (error) pending.get(id).reject(new Error(error.message));
    else pending.get(id).resolve(result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++nextId, { resolve, reject });
      socket.send(JSON.stringify({ id: nextId, method, params }));
    });
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  const typeEnglish = async () => {
    for (let index = 0; index < KEYS; index++) {
      const letter = 'abcdefghij'[index % 10];
      const key = { key: letter, code: `Key${letter.toUpperCase()}`, windowsVirtualKeyCode: letter.toUpperCase().charCodeAt(0) };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', text: letter, ...key });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
      await sleep(KEY_INTERVAL_MS);
    }
  };
  const typeKorean = async () => {
    for (let index = 0; index < KEYS; index += 3) {
      for (const text of ['ㄱ', '그', '글']) {
        await send('Input.imeSetComposition', { text, selectionStart: 1, selectionEnd: 1 });
        await sleep(KEY_INTERVAL_MS);
      }
      await send('Input.insertText', { text: '글' });
    }
  };

  let failed = false;
  for (const { label, query, slowdown } of [
    { label: '부호 없음', query: '', slowdown: 1 },
    { label: '부호 400개', query: '&proofs', slowdown: 1 },
    { label: '부호 400개, CPU 4배 느리게', query: '&proofs', slowdown: 4 },
  ]) {
    await send('Page.navigate', { url: `http://localhost:4179/?chars=${CHARACTERS}${query}` });
    await sleep(1500);
    await send('Emulation.setCPUThrottlingRate', { rate: slowdown });
    await evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent === '집필 모드로').click()`);

    for (const [place, ratio] of [['처음', 0], ['가운데', 0.5], ['끝', 1]]) {
      for (const [language, type] of [['영문', typeEnglish], ['한글', typeKorean]]) {
        await evaluate(`(() => {
          const { editor } = document.querySelector('.ProseMirror');
          editor.commands.focus(Math.max(1, Math.floor((editor.state.doc.content.size - 1) * ${ratio})));
          [...document.querySelectorAll('button')].find((b) => b.textContent === '다시 재기').click();
        })()`);
        await sleep(300);
        const lengthBefore = await evaluate(`document.querySelector('.ProseMirror').editor.getText().length`);
        await type();
        await sleep(200);
        const typed = (await evaluate(`document.querySelector('.ProseMirror').editor.getText().length`)) - lengthBefore;
        const { count, median, p95, max } = JSON.parse(
          await evaluate(`document.querySelector('#latency').dataset.summary`),
        );

        const expected = language === '영문' ? KEYS : KEYS / 3;
        if (typed !== expected) throw new Error(`${expected}자를 쳤는데 ${typed}자가 들어갔습니다.`);
        const passed = p95 <= LIMIT_MS;
        // 느린 기기를 흉내 낸 값은 참고만 한다.
        if (!passed && slowdown === 1) failed = true;
        console.log(
          `${passed ? '통과' : '초과'} | ${label} | ${place} | ${language} | ${count}번 | ` +
            `중앙값 ${median.toFixed(0)}ms | 95% ${p95.toFixed(0)}ms | 최대 ${max.toFixed(0)}ms`,
        );
      }
    }
  }
  process.exitCode = failed ? 1 : 0;
} finally {
  chrome.removeAllListeners('exit');
  const closed = new Promise((resolve) => chrome.once('exit', resolve));
  chrome.kill();
  await closed;
  await server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit();
