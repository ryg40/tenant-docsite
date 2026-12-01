// The Basic Auth values of /registry and /api/. They come from the environment at request time.
// The proxy and the home page use this one condition, so the gate and the Registry link agree.

/** The Basic Auth user and password, or null when one of them is empty or not set. */
export function basicAuthValues(): {user: string; password: string} | null {
  const user = process.env.BASIC_AUTH_USER ?? '';
  const password = process.env.BASIC_AUTH_PASSWORD ?? '';
  if (user === '' || password === '') return null;
  return {user, password};
}

/** True when both values are non-empty, so the registry can work. The caller gets no secret. */
export function basicAuthConfigured(): boolean {
  return basicAuthValues() !== null;
}
