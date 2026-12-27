import { Editor, Mark, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { createEditorExtensions, findProofIds, getBodyText, stripProofs } from '../index';

const Bold = Mark.create({ name: 'testBold', renderHTML: () => ['strong', 0] });
let editor: Editor;

function open(...paragraphs: (string | JSONContent[])[]) {
  editor = new Editor({
    extensions: [...createEditorExtensions(), Bold],
    // 퇴고 모드처럼 입력을 잠근 상태에서도 명령은 동작해야 한다.
    editable: false,
    content: {
      type: 'doc',
      content: paragraphs.map((paragraph) => ({
        type: 'paragraph',
        content: typeof paragraph === 'string' ? (paragraph ? [{ type: 'text', text: paragraph }] : []) : paragraph,
      })),
    },
  });
}

/** 문서에서 처음 나오는 글자의 위치. 부호가 없는 문단에서만 쓴다. */
function positionOf(text: string): number {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    const index = node.isText ? node.text!.indexOf(text) : -1;
    if (found < 0 && index >= 0) found = pos + index;
  });
  if (found < 0) throw new Error(`'${text}'을 찾지 못했습니다.`);
  return found;
}

function markDeletion(text: string): boolean {
  const from = positionOf(text);
  editor.commands.setTextSelection({ from, to: from + text.length });
  return editor.commands.addProofDeletion({ round: 1 });
}

function markSpaceBefore(text: string): boolean {
  editor.commands.setTextSelection(positionOf(text));
  return editor.commands.addProofSpace({ round: 1 });
}

const proofIds = () => findProofIds(editor.state.doc);
const firstId = () => proofIds()[0]!;
/** 화면에 있는 그대로의 글자. 문단은 /로 나눈다. */
const rawText = () => editor.state.doc.textBetween(0, editor.state.doc.content.size, '/');

afterEach(() => editor.destroy());

describe('삭제', () => {
  it('표시를 남겨도 본문은 그대로다', () => {
    open('아주 긴 글을 쓴다');
    expect(markDeletion('아주 ')).toBe(true);

    expect(proofIds()).toHaveLength(1);
    expect(rawText()).toBe('아주 긴 글을 쓴다');
    expect(editor.getJSON().content![0]!.content![0]).toMatchObject({
      text: '아주 ',
      marks: [{ type: 'proofDeletion', attrs: { id: firstId(), kind: 'delete', round: 1 } }],
    });
  });

  it('반영하면 글자와 표시가 사라진다', () => {
    open('아주 긴 글을 쓴다');
    markDeletion('아주 ');
    expect(editor.commands.acceptProof(firstId())).toBe(true);

    expect(rawText()).toBe('긴 글을 쓴다');
    expect(proofIds()).toEqual([]);
  });

  it('취소하면 처음 문서와 같다', () => {
    open('아주 긴 글을 쓴다');
    const before = editor.getJSON();
    markDeletion('아주 ');
    editor.commands.rejectProof(firstId());

    expect(editor.getJSON()).toEqual(before);
  });

  it('표시 바로 뒤에 이어 쓴 글자에는 번지지 않는다', () => {
    open('아주 긴');
    markDeletion('긴');
    editor.view.dispatch(editor.state.tr.insertText(' 글', 5));
    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('아주  글');
  });

  it('선택한 글이 없으면 표시하지 않는다', () => {
    open('긴 글');
    editor.commands.setTextSelection(2);
    expect(editor.commands.addProofDeletion({ round: 1 })).toBe(false);
  });

  it('문단을 넘는 표시는 함께 반영하고, 비는 문단만 없앤다', () => {
    open('첫 문단이다', '둘째', '셋째 문단이다');
    editor.commands.setTextSelection({ from: positionOf('문단'), to: positionOf('셋째') + 3 });
    editor.commands.addProofDeletion({ round: 1 });
    expect(proofIds()).toHaveLength(1);

    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('첫 /문단이다');
    editor.commands.undo();
    expect(rawText()).toBe('첫 문단이다/둘째/셋째 문단이다');
  });

  it('원래 있던 빈 문단은 건드리지 않는다', () => {
    open('첫 문단', '', '셋째');
    markDeletion('셋째');
    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('첫 문단/');
  });

  it('문서 전체를 지우면 빈 문단 하나가 남는다', () => {
    open('첫 문단', '둘째 문단');
    editor.commands.setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 });
    editor.commands.addProofDeletion({ round: 1 });
    editor.commands.acceptProof(firstId());
    expect(editor.getJSON().content).toHaveLength(1);
    expect(rawText()).toBe('');
  });

  it('서식이 섞인 글도 부호 하나로 다룬다', () => {
    open([
      { type: 'text', text: '굵은', marks: [{ type: 'testBold' }] },
      { type: 'text', text: ' 글과 보통 글' },
    ]);
    const before = editor.getJSON();
    editor.commands.setTextSelection({ from: 2, to: 5 });
    editor.commands.addProofDeletion({ round: 1 });
    expect(proofIds()).toHaveLength(1);

    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('굵과 보통 글');
    editor.commands.undo();
    editor.commands.rejectProof(firstId());
    expect(editor.getJSON()).toEqual(before);
  });
});

describe('띄움', () => {
  it('표시를 남겨도 원래 본문은 그대로다', () => {
    open('할수있다');
    expect(markSpaceBefore('수')).toBe(true);
    expect(proofIds()).toHaveLength(1);
    expect(rawText()).toBe('할수있다');
    expect(editor.getHTML()).toContain('∨');
  });

  it('반영하면 공백이 들어간다', () => {
    open('할수있다');
    markSpaceBefore('수');
    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('할 수있다');
    expect(proofIds()).toEqual([]);
  });

  it('취소하면 처음 문서와 같다', () => {
    open('할수있다');
    const before = editor.getJSON();
    markSpaceBefore('수');
    editor.commands.rejectProof(firstId());
    expect(editor.getJSON()).toEqual(before);
  });

  it('반영한 공백은 주변 서식을 따른다', () => {
    open([{ type: 'text', text: '할수있다', marks: [{ type: 'testBold' }] }]);
    markSpaceBefore('수');
    editor.commands.acceptProof(firstId());
    expect(editor.getJSON().content![0]!.content).toEqual([
      { type: 'text', text: '할 수있다', marks: [{ type: 'testBold' }] },
    ]);
  });

  it.each([
    ['문단의 처음', 1],
    ['공백 앞', 2],
    ['공백 뒤', 3],
    ['문단의 끝', 4],
  ])('%s에는 표시하지 않는다', (_, position) => {
    open('할 수');
    editor.commands.setTextSelection(position);
    expect(editor.commands.addProofSpace({ round: 1 })).toBe(false);
  });

  it('글을 선택한 상태에서는 표시하지 않는다', () => {
    open('할수있다');
    editor.commands.setTextSelection({ from: 1, to: 3 });
    expect(editor.commands.addProofSpace({ round: 1 })).toBe(false);
  });
});

describe('겹침', () => {
  it('삭제끼리 겹치지 않는다', () => {
    open('아주 긴 글');
    markDeletion('아주 긴');
    editor.commands.setTextSelection({ from: 4, to: 7 });
    expect(editor.commands.addProofDeletion({ round: 1 })).toBe(false);
    expect(proofIds()).toHaveLength(1);
  });

  it('삭제 표시 안에는 띄움을 넣지 않는다', () => {
    open('할수있다');
    markDeletion('할수');
    expect(markSpaceBefore('수')).toBe(false);
  });

  it('띄움 표시를 삭제로 덮지 않고, 맞닿은 글은 표시할 수 있다', () => {
    open('할수있다');
    markSpaceBefore('수');
    editor.commands.setTextSelection({ from: 1, to: 4 });
    expect(editor.commands.addProofDeletion({ round: 1 })).toBe(false);
    editor.commands.setTextSelection({ from: 1, to: 2 });
    expect(editor.commands.addProofDeletion({ round: 1 })).toBe(true);
  });

  it('맞닿은 두 삭제는 따로 반영한다', () => {
    open('가나다라');
    markDeletion('가나');
    markDeletion('다');
    expect(proofIds()).toHaveLength(2);
    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('다라');
    expect(proofIds()).toHaveLength(1);
  });
});

describe('실행 취소', () => {
  it('바로 이어서 남긴 부호도 하나씩 되돌리고 다시 실행한다', () => {
    open('할수있다 정말로');
    const states = [editor.getJSON()];
    const record = () => states.push(editor.getJSON());
    markSpaceBefore('수');
    record();
    markDeletion('정말로');
    record();
    editor.commands.acceptProof(proofIds()[0]!);
    record();
    editor.commands.rejectProof(proofIds()[0]!);
    record();

    for (const state of states.slice(0, -1).reverse()) {
      expect(editor.commands.undo()).toBe(true);
      expect(editor.getJSON()).toEqual(state);
    }
    for (const state of states.slice(1)) {
      editor.commands.redo();
      expect(editor.getJSON()).toEqual(state);
    }
  });

  it('같은 자리에서 바로 추가하고 반영해도 따로 되돌린다', () => {
    open('할수있다');
    markSpaceBefore('수');
    const marked = editor.getJSON();
    editor.commands.acceptProof(firstId());
    editor.commands.undo();
    expect(editor.getJSON()).toEqual(marked);
  });

  it('없는 부호를 처리하면 아무 일도 하지 않는다', () => {
    open('긴 글');
    const before = editor.state.doc;
    expect(editor.commands.acceptProof('없음')).toBe(false);
    expect(editor.commands.rejectProof('없음')).toBe(false);
    expect(editor.state.doc.eq(before)).toBe(true);
  });
});

describe('원래 본문', () => {
  it('반영하지 않은 부호를 모두 뺀다', () => {
    open('할수있다 정말로', '둘째');
    const before = editor.state.doc;
    markSpaceBefore('수');
    markDeletion('정말로');
    expect(stripProofs(editor.state.doc).eq(before)).toBe(true);
    expect(getBodyText(editor.state.doc)).toBe('할수있다 정말로\n둘째');
  });

  it('복사하면 원래 본문만 나간다', () => {
    open('할수있다 정말로');
    markSpaceBefore('수');
    markDeletion('정말로');
    editor.commands.selectAll();
    const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
    expect(text).toBe('할수있다 정말로');
    expect(dom.innerHTML).not.toMatch(/<del|<ins|∨|data-proof/);
  });

  it('저장한 JSON을 다시 열어도 부호를 처리할 수 있다', () => {
    open('할수있다');
    markSpaceBefore('수');
    const saved = JSON.parse(JSON.stringify(editor.getJSON())) as JSONContent;
    editor.destroy();
    open('');
    editor.commands.setContent(saved);
    editor.commands.acceptProof(firstId());
    expect(rawText()).toBe('할 수있다');
  });
});

describe('여러 부호', () => {
  it('어떤 순서로 처리해도 글자가 빠지거나 겹치지 않는다', () => {
    // 결과를 재현할 수 있는 간단한 난수
    let seed = 7;
    const random = (max: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % max;

    for (let round = 0; round < 30; round++) {
      const source = Array.from({ length: 40 }, (_, index) => String.fromCharCode(0xac00 + index));
      open(source.join(''));
      const original = editor.getJSON();
      const result = [...source];
      const ids: string[] = [];

      // 글자 네 개마다 부호 하나를 남긴다.
      for (let start = 0; start < 40; start += 4) {
        const accepted = random(2) === 0;
        if (random(2) === 0) {
          markDeletion(source.slice(start, start + 2).join(''));
          if (accepted) result[start] = result[start + 1] = '';
        } else {
          markSpaceBefore(source[start + 1]!);
          if (accepted) result[start] += ' ';
        }
        const id = proofIds().find((candidate) => !ids.some((entry) => entry.endsWith(candidate)))!;
        ids.push(`${accepted ? 'accept' : 'reject'}:${id}`);
      }
      expect(ids).toHaveLength(10);

      ids.sort(() => random(3) - 1);
      for (const entry of ids) {
        const [action, id] = entry.split(':') as [string, string];
        if (action === 'accept') editor.commands.acceptProof(id);
        else editor.commands.rejectProof(id);
      }
      expect(rawText()).toBe(result.join(''));
      expect(proofIds()).toEqual([]);

      for (let step = 0; step < 20; step++) editor.commands.undo();
      expect(editor.getJSON()).toEqual(original);
      editor.destroy();
    }
  });
});
