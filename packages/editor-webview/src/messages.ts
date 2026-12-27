import type { EditorMode, JSONContent } from '@yeokeum/editor';
import type { LatencySummary } from '@yeokeum/editor/testing/latency';

/** 앱이 에디터에 보내는 명령. 본문 전체는 장을 열 때만 보낸다. */
export type EditorCommand =
  | { type: 'open'; content: JSONContent; mode: EditorMode }
  | { type: 'setMode'; mode: EditorMode }
  | { type: 'addProof'; kind: 'delete' | 'space'; round: number }
  | { type: 'acceptProof' | 'rejectProof'; id: string }
  | { type: 'undo' }
  | { type: 'insertText'; text: string }
  /** 키보드만 내린다. 커서와 본문 위치는 그대로 둔다. */
  | { type: 'hideKeyboard' }
  | { type: 'showKeyboard' };

/** 키 입력마다 보내도 될 만큼 작은 상태 */
export interface EditorStatus {
  mode: EditorMode;
  selection: { from: number; to: number };
  /** 선택한 곳에 걸치거나 맞닿은 부호 */
  selectedProofIds: string[];
  /** 부호 전체의 개수 */
  proofCount: number;
  /** 시험용 입력 지연 */
  latency: LatencySummary;
}

/** 에디터가 앱에 보내는 메시지 */
export type EditorEvent =
  | { type: 'ready' }
  | { type: 'status'; status: EditorStatus }
  /** 입력이 멈췄을 때만 보낸다. */
  | { type: 'content'; content: JSONContent };

/** WebView에서 실행할 코드로 바꾼다. */
export function toScript(command: EditorCommand): string {
  return `window.yeokeumEditor?.receive(${JSON.stringify(command)});true;`;
}

export function parseEvent(data: string): EditorEvent {
  return JSON.parse(data) as EditorEvent;
}
