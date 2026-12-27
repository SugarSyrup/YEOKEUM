import type { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { createEditor, findProofIds, getEditorMode, setEditorMode, type EditorMode } from './index';

let editor: Editor;

function open(mode: EditorMode) {
  editor = createEditor({
    mode,
    content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '할수있다' }] }] },
  });
}

const text = () => editor.state.doc.textContent;
const caret = () => editor.view.dom.querySelector('.proof-caret');

afterEach(() => editor.destroy());

describe('퇴고 모드', () => {
  it('본문을 잠그고 포커스는 받는다', () => {
    open('revise');
    expect(editor.view.editable).toBe(false);
    expect(editor.view.dom.getAttribute('contenteditable')).toBe('false');
    expect(editor.view.dom.tabIndex).toBe(0);
  });

  it('부호와 무관한 본문 변경 명령은 막는다', () => {
    open('revise');
    editor.view.dispatch(editor.state.tr.insertText('가', 1));
    editor.commands.insertContent('나');
    editor.commands.deleteRange({ from: 1, to: 3 });
    expect(text()).toBe('할수있다');
  });

  it('부호 추가, 반영, 취소, 실행 취소는 된다', () => {
    open('revise');
    const firstId = () => findProofIds(editor.state.doc)[0]!;
    editor.commands.setTextSelection(2);
    editor.commands.addProofSpace({ round: 1 });
    editor.commands.acceptProof(firstId());
    expect(text()).toBe('할 수있다');
    editor.commands.undo();
    editor.commands.rejectProof(firstId());
    expect(text()).toBe('할수있다');
    expect(findProofIds(editor.state.doc)).toEqual([]);
  });

  it('다른 본문을 열 수 있다', () => {
    open('revise');
    editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '다음 장' }] }] });
    expect(text()).toBe('다음 장');
  });

  it('글자 사이를 고르면 커서를 그리고, 글을 선택하면 지운다', () => {
    open('revise');
    editor.commands.setTextSelection(3);
    expect(caret()?.previousSibling?.textContent).toBe('할수');
    editor.commands.setTextSelection({ from: 1, to: 3 });
    expect(caret()).toBeNull();
  });
});

describe('모드 전환', () => {
  it('집필 모드로 돌아오면 다시 쓸 수 있고 선택 위치가 남는다', () => {
    open('revise');
    editor.commands.setTextSelection(3);
    setEditorMode(editor, 'write');
    expect(getEditorMode(editor.state)).toBe('write');
    expect(caret()).toBeNull();
    expect(editor.state.selection.from).toBe(3);
    editor.commands.insertContent('도');
    expect(text()).toBe('할수도있다');
  });

  it('모드 전환은 실행 취소에 들어가지 않는다', () => {
    open('write');
    editor.commands.insertContentAt(5, '.');
    setEditorMode(editor, 'revise');
    editor.commands.undo();
    expect(text()).toBe('할수있다');
    expect(getEditorMode(editor.state)).toBe('revise');
  });
});
