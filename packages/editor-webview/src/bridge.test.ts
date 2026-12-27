import { createSample } from '@yeokeum/editor/testing/sample';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBridge } from './bridge';
import { parseEvent, toScript, type EditorCommand, type EditorEvent } from './messages';

let events: EditorEvent[];
let bridge: ReturnType<typeof createBridge>;

/** 앱에서 WebView로 넘어갈 때처럼 문자열로 바꿔 보낸다. */
function send(command: EditorCommand) {
  window.yeokeumEditor = bridge;
  new Function('window', toScript(command))(window);
}

const contents = () => events.filter(({ type }) => type === 'content');
const text = () => bridge.editor.state.doc.textContent;
function lastStatus() {
  vi.advanceTimersByTime(50);
  const event = events.findLast(({ type }) => type === 'status');
  if (event?.type !== 'status') throw new Error('상태를 받지 못했습니다.');
  return event.status;
}

beforeEach(() => {
  vi.useFakeTimers();
  events = [];
  const element = document.body.appendChild(document.createElement('div'));
  bridge = createBridge(element, (event) => events.push(parseEvent(JSON.stringify(event))));
});

afterEach(() => {
  bridge.destroy();
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('앱과 에디터의 메시지', () => {
  it('준비되면 알리고, 본문을 연 것만으로는 저장하지 않는다', () => {
    expect(events[0]).toEqual({ type: 'ready' });
    send({ type: 'open', content: createSample(), mode: 'revise' });
    vi.advanceTimersByTime(2000);
    expect(contents()).toEqual([]);
    expect(lastStatus()).toMatchObject({ mode: 'revise', proofCount: 0 });
  });

  it('입력이 멈춘 뒤 본문을 한 번만 보낸다', () => {
    send({ type: 'open', content: createSample(), mode: 'write' });
    for (let index = 0; index < 5; index++) {
      send({ type: 'insertText', text: '가' });
      vi.advanceTimersByTime(300);
    }
    expect(contents()).toHaveLength(0);
    vi.advanceTimersByTime(500);
    expect(contents()).toEqual([{ type: 'content', content: bridge.editor.getJSON() }]);
  });

  it('부호를 추가하고 고른 부호를 반영한다', () => {
    send({ type: 'open', content: createSample(), mode: 'revise' });
    bridge.editor.commands.setTextSelection({ from: 1, to: 5 });
    send({ type: 'addProof', kind: 'delete', round: 1 });
    const { selectedProofIds, proofCount } = lastStatus();
    expect(proofCount).toBe(1);
    expect(selectedProofIds).toHaveLength(1);

    send({ type: 'acceptProof', id: selectedProofIds[0]! });
    expect(text().startsWith('글을 한권으로')).toBe(true);
    send({ type: 'undo' });
    send({ type: 'rejectProof', id: selectedProofIds[0]! });
    expect(text().startsWith('흩어진 글을')).toBe(true);
    expect(lastStatus().proofCount).toBe(0);
  });

  it('키보드를 내렸다 올려도 커서가 그대로이고 그 자리에 메모를 넣는다', () => {
    send({ type: 'open', content: createSample(), mode: 'write' });
    bridge.editor.commands.setTextSelection(4);
    send({ type: 'showKeyboard' });
    send({ type: 'hideKeyboard' });
    expect(document.activeElement).not.toBe(bridge.editor.view.dom);
    expect(lastStatus().selection).toEqual({ from: 4, to: 4 });

    send({ type: 'insertText', text: '<b>"메모"</b>\n' });
    send({ type: 'showKeyboard' });
    expect(document.activeElement).toBe(bridge.editor.view.dom);
    expect(text().startsWith('흩어진<b>"메모"</b>\n 글을')).toBe(true);
  });
});
