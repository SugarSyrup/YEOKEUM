import type { JSONContent } from '@yeokeum/editor';

const shortSample = [
  '흩어진 글을 한권으로 엮는다. 밖에서 적어 둔 메모를 옆에 띄워 놓고 이어서 쓴다.',
  '퇴고할 때는 본문을 잠그고 고칠곳을 표시만 한다. 표시를 반영할 때만 글이 바뀐다.',
  'The manuscript stays locked while you read.',
];

const PARAGRAPH_LENGTH = 250;

/** 주소의 ?chars=50000으로 긴 문서를, &proofs로 문단마다 부호가 두 개 있는 문서를 연다. */
export function createSample(search: string): JSONContent {
  const params = new URLSearchParams(search);
  const characters = Number(params.get('chars') ?? 0);
  const withProofs = params.has('proofs');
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
