/** Token con la forma de un JWT, sin firmar: solo sirve para los tests. */
export function fakeToken(expiresInSeconds: number): string {
  const payload = { sub: 'admin', exp: Math.floor(Date.now() / 1000) + expiresInSeconds };
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}
