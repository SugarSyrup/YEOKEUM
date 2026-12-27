import { closeHistory } from '@tiptap/pm/history';
import type { Transaction } from '@tiptap/pm/state';
import { findProofParts, type ProofPart } from './find';
import { PROOF_DELETION, PROOF_INSERTION } from './schema';
import type { ProofInsertionAttrs } from './types';

const PROOF_META = 'proof';

/** 부호를 남기거나 처리하는 변경인지 본다. 퇴고 모드에서는 이런 변경만 허용한다. */
export function isProofTransaction(tr: Transaction): boolean {
  return tr.getMeta(PROOF_META) === true;
}

/**
 * 부호를 다루는 변경임을 표시하고, 하나씩 실행 취소할 수 있게 앞의 변경과 나눈다.
 * 나누지 않으면 같은 자리에 이어서 한 변경이 한 번에 취소된다.
 */
function markAsProof(tr: Transaction): void {
  closeHistory(tr.setMeta(PROOF_META, true));
}

/** 선택한 글에 삭제 표시를 남긴다. 다른 부호와 겹치면 아무것도 하지 않는다. */
export function addDeletion(tr: Transaction, id: string, round: number): boolean {
  const { from, to } = tr.selection;
  if (tr.doc.textBetween(from, to) === '') return false;
  if (findProofParts(tr.doc, from, to).length > 0) return false;

  const mark = tr.doc.type.schema.mark(PROOF_DELETION, { id, kind: 'delete', round });
  markAsProof(tr);
  tr.addMark(from, to, mark);
  return true;
}

/** 글자 사이에 띄움 표시를 남긴다. 이미 띄어져 있거나 다른 부호 안이면 아무것도 하지 않는다. */
export function addSpace(tr: Transaction, id: string, round: number): boolean {
  const { $from, empty } = tr.selection;
  const { nodeBefore, nodeAfter } = $from;
  if (!empty || !nodeBefore?.isText || !nodeAfter?.isText) return false;
  if (/\s$/.test(nodeBefore.text ?? '') || /^\s/.test(nodeAfter.text ?? '')) return false;

  const deletionBefore = nodeBefore.marks.find(({ type }) => type.name === PROOF_DELETION);
  const insideDeletion = deletionBefore?.isInSet(nodeAfter.marks) ?? false;
  if (insideDeletion) return false;

  // 반영한 글자가 주변 서식을 따르도록 서식을 함께 담아 둔다.
  const marks = $from.marks().filter(({ type }) => type.name !== PROOF_DELETION);
  const attrs: ProofInsertionAttrs = { id, kind: 'space', round, text: ' ' };
  markAsProof(tr);
  tr.insert($from.pos, tr.doc.type.schema.node(PROOF_INSERTION, attrs, undefined, marks));
  return true;
}

function acceptPart(tr: Transaction, part: ProofPart, from: number, to: number): void {
  if (part.type === 'insertion') {
    const { text } = part.node.attrs as ProofInsertionAttrs;
    tr.replaceWith(from, to, tr.doc.type.schema.text(text, part.node.marks));
    return;
  }

  tr.delete(from, to);

  // 글자가 모두 지워진 문단은 빈 줄로 남기지 않는다. 문서의 유일한 문단이면 남긴다.
  const $from = tr.doc.resolve(from);
  if ($from.depth === 0 || $from.parent.content.size > 0) return;
  const index = $from.index(-1);
  if ($from.node(-1).canReplace(index, index + 1)) tr.delete($from.before(), $from.after());
}

function rejectPart(tr: Transaction, part: ProofPart, from: number, to: number): void {
  if (part.type === 'insertion') tr.delete(from, to);
  else tr.removeMark(from, to, part.mark);
}

/** 같은 id의 조각을 한 트랜잭션에서 모두 반영하거나 취소한다. */
export function resolveProof(tr: Transaction, id: string, action: 'accept' | 'reject'): boolean {
  const parts = findProofParts(tr.doc).filter((part) => part.id === id);
  if (parts.length === 0) return false;

  markAsProof(tr);
  const start = tr.mapping.maps.length;
  const resolvePart = action === 'accept' ? acceptPart : rejectPart;

  for (const part of parts) {
    const mapping = tr.mapping.slice(start);
    resolvePart(tr, part, mapping.map(part.from, 1), mapping.map(part.to, -1));
  }
  return true;
}
