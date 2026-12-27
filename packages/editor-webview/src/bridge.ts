import {
  createEditor,
  findProofIds,
  getEditorMode,
  setEditorMode,
  type Editor,
} from '@yeokeum/editor';
import { measureLatency } from '@yeokeum/editor/testing/latency';
import type { EditorCommand, EditorEvent, EditorStatus } from './messages';

/** 입력이 멈춘 뒤 본문을 보낼 때까지 기다리는 시간 */
const CONTENT_DELAY_MS = 500;

export function createBridge(element: HTMLElement, send: (event: EditorEvent) => void) {
  const editor = createEditor({ element });
  const { dom } = editor.view;
  const meter = measureLatency(element, scheduleStatus);

  let statusFrame = 0;
  let contentTimer: ReturnType<typeof setTimeout> | undefined;

  /** 한 프레임에 여러 번 바뀌어도 한 번만 보낸다. */
  function scheduleStatus() {
    if (statusFrame) return;
    statusFrame = requestAnimationFrame(() => {
      statusFrame = 0;
      if (!editor.isDestroyed) send({ type: 'status', status: getStatus(editor, meter.summarize()) });
    });
  }

  function scheduleContent() {
    clearTimeout(contentTimer);
    contentTimer = setTimeout(() => {
      // 한글 조합 중에는 저장하지 않는다. 조합이 끝나면 다시 예약된다.
      if (!editor.view.composing) send({ type: 'content', content: editor.getJSON() });
    }, CONTENT_DELAY_MS);
  }

  function keepCursorVisible() {
    if (editor.isFocused) editor.commands.scrollIntoView();
  }

  editor.on('transaction', ({ transaction }) => {
    scheduleStatus();
    if (transaction.docChanged && !transaction.getMeta('preventUpdate')) scheduleContent();
  });
  dom.addEventListener('compositionend', scheduleContent);
  // 키보드가 올라와 화면이 줄어들면 커서가 가려질 수 있다.
  window.addEventListener('resize', keepCursorVisible);

  function receive(command: EditorCommand) {
    switch (command.type) {
      case 'open':
        editor.commands.setContent(command.content, { emitUpdate: false });
        setEditorMode(editor, command.mode);
        meter.reset();
        break;
      case 'setMode':
        setEditorMode(editor, command.mode);
        break;
      case 'addProof':
        if (command.kind === 'delete') editor.commands.addProofDeletion({ round: command.round });
        else editor.commands.addProofSpace({ round: command.round });
        break;
      case 'acceptProof':
        editor.commands.acceptProof(command.id);
        break;
      case 'rejectProof':
        editor.commands.rejectProof(command.id);
        break;
      case 'undo':
        editor.commands.undo();
        break;
      case 'insertText':
        editor.view.dispatch(editor.state.tr.insertText(command.text).scrollIntoView());
        break;
      case 'hideKeyboard':
        // Android WebView는 inputmode="none"으로 키보드를 내리지 않는다.
        // 포커스를 풀어도 선택 위치는 에디터 상태에 남는다.
        dom.blur();
        break;
      case 'showKeyboard':
        // 본문을 스크롤하지 않고 저장된 선택 위치로 포커스를 되돌린다.
        editor.view.focus();
        break;
    }
  }

  send({ type: 'ready' });

  return {
    editor,
    receive,
    destroy() {
      clearTimeout(contentTimer);
      cancelAnimationFrame(statusFrame);
      window.removeEventListener('resize', keepCursorVisible);
      meter.stop();
      editor.destroy();
    },
  };
}

function getStatus(editor: Editor, latency: EditorStatus['latency']): EditorStatus {
  const { doc, selection } = editor.state;
  const { from, to } = selection;

  return {
    mode: getEditorMode(editor.state),
    selection: { from, to },
    selectedProofIds: findProofIds(doc, Math.max(0, from - 1), Math.min(doc.content.size, to + 1)),
    proofCount: findProofIds(doc).length,
    latency,
  };
}
