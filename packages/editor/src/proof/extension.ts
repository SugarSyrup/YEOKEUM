import { Extension } from '@tiptap/core';
import { Slice } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { stripProofsFromFragment } from './body';
import { addDeletion, addSpace, resolveProof } from './commands';
import { createId } from './create-id';
import { ProofDeletion, ProofInsertion } from './schema';

interface AddProofOptions {
  round: number;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    proof: {
      /** 선택한 글에 삭제 표시를 남긴다. */
      addProofDeletion: (options: AddProofOptions) => ReturnType;
      /** 커서 위치에 띄움 표시를 남긴다. */
      addProofSpace: (options: AddProofOptions) => ReturnType;
      /** 부호를 본문에 적용하고 표시를 지운다. */
      acceptProof: (id: string) => ReturnType;
      /** 본문은 그대로 두고 표시만 지운다. */
      rejectProof: (id: string) => ReturnType;
    };
  }
}

function stripSlice(slice: Slice): Slice {
  const content = stripProofsFromFragment(slice.content);
  return content.size === 0 ? Slice.empty : new Slice(content, slice.openStart, slice.openEnd);
}

export const Proof = Extension.create({
  name: 'proof',

  addExtensions() {
    return [ProofDeletion, ProofInsertion];
  },

  addCommands() {
    return {
      addProofDeletion:
        ({ round }) =>
        ({ tr }) =>
          addDeletion(tr, createId(), round),
      addProofSpace:
        ({ round }) =>
        ({ tr }) =>
          addSpace(tr, createId(), round),
      acceptProof:
        (id) =>
        ({ tr }) =>
          resolveProof(tr, id, 'accept'),
      rejectProof:
        (id) =>
        ({ tr }) =>
          resolveProof(tr, id, 'reject'),
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('proofClipboard'),
        props: {
          // 원래 본문만 복사한다. 붙여 넣을 때도 빼서 같은 id가 두 곳에 생기지 않게 한다.
          transformCopied: stripSlice,
          transformPasted: stripSlice,
        },
      }),
    ];
  },
});
