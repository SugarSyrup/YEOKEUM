import { Fragment, type Node } from '@tiptap/pm/model';
import { PROOF_DELETION, PROOF_INSERTION } from './schema';

export function stripProofsFromFragment(fragment: Fragment): Fragment {
  const nodes: Node[] = [];

  fragment.forEach((node) => {
    if (node.type.name === PROOF_INSERTION) return;
    const marks = node.marks.filter(({ type }) => type.name !== PROOF_DELETION);
    const content = node.isText ? node : node.copy(stripProofsFromFragment(node.content));
    nodes.push(content.mark(marks));
  });

  return Fragment.fromArray(nodes);
}

/** 반영하지 않은 부호를 모두 뺀 원래 본문. 글자 수, 복사, 내보내기, 회차 비교에 쓴다. */
export function stripProofs(doc: Node): Node {
  return doc.copy(stripProofsFromFragment(doc.content));
}

/** 원래 본문의 글자. 문단은 줄바꿈으로 나눈다. */
export function getBodyText(doc: Node): string {
  const body = stripProofs(doc);
  return body.textBetween(0, body.content.size, '\n');
}
