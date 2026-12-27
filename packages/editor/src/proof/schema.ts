import { Mark, mergeAttributes, Node, type Attributes } from '@tiptap/core';
import { proofDefinitions } from './definitions';
import type { ProofInsertionAttrs } from './types';

export const PROOF_DELETION = 'proofDeletion';
export const PROOF_INSERTION = 'proofInsertion';

function dataAttribute(name: string, type: 'string' | 'number') {
  const key = `data-proof-${name}`;

  return {
    isRequired: true,
    validate: type,
    parseHTML: (element: HTMLElement) => {
      const value = element.getAttribute(key);
      return type === 'number' ? Number(value) : value;
    },
    renderHTML: (attributes: Record<string, unknown>) => ({ [key]: attributes[name] }),
  };
}

const proofAttributes = (): Attributes => ({
  id: dataAttribute('id', 'string'),
  kind: dataAttribute('kind', 'string'),
  round: dataAttribute('round', 'number'),
});

/** 원문의 글자를 지울 때. 끝에 이어 쓴 글자에는 번지지 않는다. */
export const ProofDeletion = Mark.create({
  name: PROOF_DELETION,
  inclusive: false,

  addAttributes: proofAttributes,

  parseHTML() {
    return [{ tag: 'del[data-proof-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['del', HTMLAttributes, 0];
  },
});

/** 원문에 없는 글자를 넣을 때. 원문과 섞이지 않도록 글자가 아닌 노드에 담는다. */
export const ProofInsertion = Node.create({
  name: PROOF_INSERTION,
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return { ...proofAttributes(), text: dataAttribute('text', 'string') };
  },

  parseHTML() {
    return [{ tag: 'ins[data-proof-id]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const { kind, text } = node.attrs as ProofInsertionAttrs;
    const { name, symbol } = proofDefinitions[kind];
    return ['ins', mergeAttributes(HTMLAttributes, { 'aria-label': name }), symbol ?? text];
  },
});
