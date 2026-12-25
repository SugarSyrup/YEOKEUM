import { countCharacters } from '@yeokeum/core';

const sample = '흩어진 글을 엮다.';

export function App() {
  const count = countCharacters(sample);

  return (
    <main>
      <h1>엮음</h1>
      <p>{sample}</p>
      <p>
        공백 포함 {count.withSpaces}자, 공백 제외 {count.withoutSpaces}자
      </p>
    </main>
  );
}
