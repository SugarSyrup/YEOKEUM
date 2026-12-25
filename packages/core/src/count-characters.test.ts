import { describe, expect, it } from 'vitest';
import { countCharacters } from './index';

describe('countCharacters', () => {
  it('빈 글은 0자다', () => {
    expect(countCharacters('')).toEqual({ withSpaces: 0, withoutSpaces: 0 });
  });

  it('공백을 포함한 수와 뺀 수를 함께 센다', () => {
    expect(countCharacters('흩어진 글을 엮다.')).toEqual({ withSpaces: 10, withoutSpaces: 8 });
  });

  it('줄바꿈은 세지 않는다', () => {
    expect(countCharacters('첫 줄\r\n둘째 줄\n')).toEqual({ withSpaces: 7, withoutSpaces: 5 });
  });

  it('자모가 풀린 한글도 한 글자로 센다', () => {
    expect(countCharacters('엮음'.normalize('NFD'))).toEqual({ withSpaces: 2, withoutSpaces: 2 });
  });

  it('UTF-16 두 자리를 쓰는 글자도 한 글자로 센다', () => {
    expect(countCharacters('𠮷📖')).toEqual({ withSpaces: 2, withoutSpaces: 2 });
  });
});
