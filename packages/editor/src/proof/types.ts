/** 지금 쓸 수 있는 부호. 나머지는 구현할 때 더한다(docs/06-engineering.md). */
export type ProofKind = 'delete' | 'space';

export interface ProofAttrs {
  /** 같은 id는 함께 반영하거나 취소한다. */
  id: string;
  kind: ProofKind;
  /** 표시를 남긴 퇴고 회차 */
  round: number;
}

export interface ProofInsertionAttrs extends ProofAttrs {
  /** 반영하면 본문에 들어갈 글자 */
  text: string;
}
