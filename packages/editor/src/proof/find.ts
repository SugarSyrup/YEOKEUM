import type { Mark, Node } from '@tiptap/pm/model';
import { PROOF_DELETION, PROOF_INSERTION } from './schema';
import type { ProofInsertionAttrs } from './types';

/** 부호 하나를 이루는 조각. 서식이 다르거나 문단을 넘으면 여러 조각이 된다. */
export type ProofPart =
  | { type: 'deletion'; id: string; from: number; to: number; mark: Mark }
  | { type: 'insertion'; id: string; from: number; to: number; node: Node };

export function findProofParts(doc: Node, from = 0, to = doc.content.size): ProofPart[] {
  const parts: ProofPart[] = [];
  if (from >= to) return parts;

  doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isInline) return;
    const range = { from: pos, to: pos + node.nodeSize };

    if (node.type.name === PROOF_INSERTION) {
      const { id } = node.attrs as ProofInsertionAttrs;
      parts.push({ type: 'insertion', id, ...range, node });
    }

    const mark = node.marks.find(({ type }) => type.name === PROOF_DELETION);
    if (mark) parts.push({ type: 'deletion', id: mark.attrs.id as string, ...range, mark });
  });

  return parts;
}

/** 범위에 걸친 부호의 id를 문서 순서대로 돌려준다. 범위를 비우면 문서 전체에서 찾는다. */
export function findProofIds(doc: Node, from?: number, to?: number): string[] {
  return [...new Set(findProofParts(doc, from, to).map(({ id }) => id))];
}
