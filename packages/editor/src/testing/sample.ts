import type { JSONContent } from '@tiptap/core';

const shortSample = [
  '흩어진 글을 한권으로 엮는다. 밖에서 적어 둔 메모를 옆에 띄워 놓고 이어서 쓴다.',
  '퇴고할 때는 본문을 잠그고 고칠곳을 표시만 한다. 표시를 반영할 때만 글이 바뀐다.',
  'The manuscript stays locked while you read.',
];

const PARAGRAPH_LENGTH = 250;

export interface SampleOptions {
  /** 글자 수. 비우면 짧은 예문을 만든다. */
  characters?: number;
  /** 문단마다 부호를 두 개씩 넣는다. */
  withProofs?: boolean;
}

/** 에디터를 시험할 때 쓰는 문서 */
export function createSample({ characters = 0, withProofs = false }: SampleOptions = {}): JSONContent {
  if (!characters) return createDocument(shortSample.map((text) => [{ type: 'text', text }]));

  const sentences = `${shortSample[0]} ${shortSample[1]} `;
  const source = sentences.repeat(Math.ceil(characters / sentences.length) + 1);

  return createDocument(
    Array.from({ length: Math.ceil(characters / PARAGRAPH_LENGTH) }, (_, index) => {
      const start = index * PARAGRAPH_LENGTH;
      const text = source.slice(start, Math.min(start + PARAGRAPH_LENGTH, characters));
      if (!withProofs || text.length < 40) return [{ type: 'text', text }];

      const proof = (kind: string) => ({ id: `${kind}-${index}`, kind, round: 1 });
      return [
        { type: 'text', text: text.slice(0, 10) },
        { type: 'text', text: text.slice(10, 14), marks: [{ type: 'proofDeletion', attrs: proof('delete') }] },
        { type: 'text', text: text.slice(14, 30) },
        { type: 'proofInsertion', attrs: { ...proof('space'), text: ' ' } },
        { type: 'text', text: text.slice(30) },
      ];
    }),
  );
}

function createDocument(paragraphs: JSONContent[][]): JSONContent {
  return { type: 'doc', content: paragraphs.map((content) => ({ type: 'paragraph', content })) };
}
