export interface CharacterCount {
  withSpaces: number;
  withoutSpaces: number;
}

/**
 * 글자 수를 센다. 줄바꿈은 두 값 모두에서 뺀다.
 * macOS 파일처럼 자모가 풀린 한글(NFD)도 한 글자로 세도록 먼저 합친다.
 */
export function countCharacters(text: string): CharacterCount {
  const characters = Array.from(text.normalize('NFC').replace(/[\r\n]/g, ''));

  return {
    withSpaces: characters.length,
    withoutSpaces: characters.filter((character) => !/\s/.test(character)).length,
  };
}
