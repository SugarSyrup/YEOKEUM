import { Extension, type Editor } from '@tiptap/core';
import { isHistoryTransaction } from '@tiptap/pm/history';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { isProofTransaction } from './proof/commands';

/** write는 집필, revise는 퇴고 모드다. 퇴고 모드에서는 본문을 잠그고 표시만 남긴다. */
export type EditorMode = 'write' | 'revise';

const modeKey = new PluginKey<EditorMode>('editorMode');

export function getEditorMode(state: EditorState): EditorMode {
  return modeKey.getState(state) ?? 'write';
}

/**
 * 퇴고 모드에서 허용할 변경인지 본다. editable: false는 사용자의 입력만 막으므로,
 * 본문을 바꾸는 다른 명령이 퇴고 모드에서 실행되는 것은 여기서 막는다.
 */
function isAllowedInRevise(tr: Transaction): boolean {
  return (
    !tr.docChanged ||
    isProofTransaction(tr) ||
    isHistoryTransaction(tr) ||
    // 다른 장이나 동기화한 본문을 여는 setContent
    tr.getMeta('preventUpdate') !== undefined
  );
}

function createCaret(): HTMLElement {
  const caret = document.createElement('span');
  caret.className = 'proof-caret';
  return caret;
}

export const Mode = Extension.create<{ initialMode: EditorMode }>({
  name: 'mode',

  addOptions() {
    return { initialMode: 'write' };
  },

  addProseMirrorPlugins() {
    const { initialMode } = this.options;

    return [
      new Plugin<EditorMode>({
        key: modeKey,
        state: {
          init: () => initialMode,
          apply: (tr, mode) => (tr.getMeta(modeKey) as EditorMode | undefined) ?? mode,
        },
        filterTransaction: (tr, state) => getEditorMode(state) === 'write' || isAllowedInRevise(tr),
        props: {
          editable: (state) => getEditorMode(state) === 'write',
          attributes: (state): Record<string, string> => {
            const mode = getEditorMode(state);
            // 브라우저가 페이지를 번역하면 번역된 글이 원고에 섞일 수 있어 끈다.
            const attributes = { 'data-mode': mode, translate: 'no' };
            // 잠긴 본문도 포커스를 받아야 단축키를 쓸 수 있다.
            return mode === 'revise' ? { ...attributes, tabindex: '0' } : attributes;
          },
          // 잠긴 본문에는 브라우저 커서가 없으므로 직접 그린다.
          decorations: (state) => {
            const { selection } = state;
            if (getEditorMode(state) === 'write') return null;
            if (!(selection instanceof TextSelection) || !selection.empty) return null;
            return DecorationSet.create(state.doc, [
              Decoration.widget(selection.from, createCaret, { key: 'proof-caret', ignoreSelection: true }),
            ]);
          },
        },
      }),
    ];
  },
});

function applyMode(editor: Editor, mode: EditorMode): void {
  if (editor.isDestroyed || getEditorMode(editor.state) === mode) return;
  editor.view.dispatch(editor.state.tr.setMeta(modeKey, mode));
}

/** 모드를 바꾼다. 한글을 조합하는 중이면 조합한 글자가 본문에 들어간 뒤에 바꾼다. */
export function setEditorMode(editor: Editor, mode: EditorMode): void {
  const { view } = editor;
  if (!view.composing) {
    applyMode(editor, mode);
    return;
  }

  view.dom.addEventListener(
    'compositionend',
    // ProseMirror가 조합을 마무리하는 시간(20ms)을 기다린다.
    () => setTimeout(() => setEditorMode(editor, mode), 50),
    { once: true },
  );
  // 포커스를 옮기면 입력기가 조합을 끝낸다.
  view.dom.blur();
}
