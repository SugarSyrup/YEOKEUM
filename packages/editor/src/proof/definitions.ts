import type { ProofKind } from './types';

export interface ProofDefinition {
  kind: ProofKind;
  name: string;
  /** 본문 안에 그리는 기호. 글자 모양만 바꾸는 부호에는 없다. */
  symbol?: string;
}

/** 부호 정의는 이 목록에만 둔다. 도구 막대, 도움표, 단축키가 함께 읽는다. */
export const proofDefinitions: Record<ProofKind, ProofDefinition> = {
  delete: { kind: 'delete', name: '삭제' },
  space: { kind: 'space', name: '띄움', symbol: '∨' },
};
