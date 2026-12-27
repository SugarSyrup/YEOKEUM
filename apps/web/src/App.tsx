import { countCharacters } from '@yeokeum/core';
import {
  createEditor,
  findProofIds,
  getBodyText,
  getEditorMode,
  setEditorMode,
  type Editor,
} from '@yeokeum/editor';
import '@yeokeum/editor/styles.css';
import { useEffect, useReducer, useRef, useState } from 'react';

const sample = [
  '흩어진 글을 한권으로 엮는다. 밖에서 적어 둔 메모를 옆에 띄워 놓고 이어서 쓴다.',
  '퇴고할 때는 본문을 잠그고 고칠곳을 표시만 한다. 표시를 반영할 때만 글이 바뀐다.',
  'The manuscript stays locked while you read.',
];

const content = {
  type: 'doc',
  content: sample.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
};

/** 에디터 검증(T2~T3)용 화면. 실제 집필·퇴고 화면은 2단계부터 만든다. */
export function App() {
  const container = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (!container.current) return;
    const created = createEditor({ element: container.current, content, mode: 'revise' });
    created.on('transaction', refresh);
    setEditor(created);
    return () => created.destroy();
  }, []);

  return (
    <main style={{ maxWidth: 720, margin: '40px auto', lineHeight: 1.8 }}>
      <h1>엮음 에디터 시험</h1>
      {editor && !editor.isDestroyed && <Controls editor={editor} />}
      <div ref={container} />
    </main>
  );
}

function Controls({ editor }: { editor: Editor }) {
  const mode = getEditorMode(editor.state);
  const body = getBodyText(editor.state.doc);
  const count = countCharacters(body);
  const proofIds = findProofIds(editor.state.doc);

  return (
    // 단추를 눌러도 본문의 선택이 풀리지 않게 한다.
    <div onMouseDown={(event) => event.preventDefault()}>
      <p>
        <button onClick={() => setEditorMode(editor, mode === 'write' ? 'revise' : 'write')}>
          {mode === 'write' ? '퇴고 모드로' : '집필 모드로'}
        </button>{' '}
        <button onClick={() => editor.commands.addProofDeletion({ round: 1 })}>삭제</button>{' '}
        <button onClick={() => editor.commands.addProofSpace({ round: 1 })}>띄움</button>{' '}
        <button onClick={() => editor.commands.undo()}>실행 취소</button>
      </p>
      <p>
        지금은 <strong>{mode === 'write' ? '집필' : '퇴고'} 모드</strong>. 공백 포함 {count.withSpaces}자, 공백 제외{' '}
        {count.withoutSpaces}자. 처음 본문과{' '}
        <strong>{body === sample.join('\n') ? '같음' : '다름'}</strong>.
      </p>
      {proofIds.map((id, index) => (
        <p key={id}>
          부호 {index + 1}{' '}
          <button onClick={() => editor.commands.acceptProof(id)}>반영</button>{' '}
          <button onClick={() => editor.commands.rejectProof(id)}>취소</button>
        </p>
      ))}
    </div>
  );
}
