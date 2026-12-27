/** crypto.randomUUID는 WebView처럼 보안 컨텍스트가 아닌 곳에 없을 수 있어 쓰지 않는다. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
