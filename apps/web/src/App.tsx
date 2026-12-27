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
import { measureLatency, type LatencyMeter } from '@yeokeum/editor/testing/latency';
import { createSample } from '@yeokeum/editor/testing/sample';
import { useEffect, useReducer, useRef, useState } from 'react';

// 주소에 ?chars=50000을 붙이면 긴 문서를, &proofs를 더하면 부호가 많은 문서를 연다.
const params = new URLSearchParams(window.location.search);
const content = createSample({ characters: Number(params.get('chars') ?? 0), withProofs: params.has('proofs') });

/** 에디터 검증(T2~T4)용 화면. 실제 집필·퇴고 화면은 2단계부터 만든다. */
export function App() {
  const container = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [meter, setMeter] = useState<LatencyMeter | null>(null);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (!container.current) return;
    const created = createEditor({ element: container.current, content, mode: 'revise' });
    created.on('transaction', refresh);
    const createdMeter = measureLatency(container.current, refresh);
    setEditor(created);
    setMeter(createdMeter);
    return () => {
      createdMeter.stop();
      created.destroy();
    };
  }, []);

  return (
    <main style={{ maxWidth: 720, margin: '40px auto', lineHeight: 1.8 }}>
      <h1>엮음 에디터 시험</h1>
      {editor && !editor.isDestroyed && <Controls editor={editor} />}
      {meter && <Latency meter={meter} />}
      <div ref={container} />
    </main>
  );
}

function Latency({ meter }: { meter: LatencyMeter }) {
  const { count, median, p95, max } = meter.summarize();

  return (
    <p id="latency" data-summary={JSON.stringify({ count, median, p95, max })}>
      입력 {count}번, 화면 반영까지 중앙값 {median.toFixed(0)}ms, 95% {p95.toFixed(0)}ms, 최대 {max.toFixed(0)}ms{' '}
      <button onClick={meter.reset}>다시 재기</button>
    </p>
  );
}

function Controls({ editor }: { editor: Editor }) {
  // 처음 연 본문과 비교해 퇴고 모드에서 본문이 바뀌지 않는지 보여 준다.
  const [initialBody] = useState(() => getBodyText(editor.state.doc));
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
        <strong>{body === initialBody ? '같음' : '다름'}</strong>.
      </p>
      {proofIds.length > 3 && <p>부호 {proofIds.length}개 중 3개만 보여 준다.</p>}
      {proofIds.slice(0, 3).map((id, index) => (
        <p key={id}>
          부호 {index + 1}{' '}
          <button onClick={() => editor.commands.acceptProof(id)}>반영</button>{' '}
          <button onClick={() => editor.commands.rejectProof(id)}>취소</button>
        </p>
      ))}
    </div>
  );
}
