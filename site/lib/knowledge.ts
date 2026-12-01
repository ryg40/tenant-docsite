// The OpenKnowledge menu item. The switch and the URL come from the environment at request time,
// so a change needs only a container restart, and no host name is in the source.

/** True when OPENKNOWLEDGE_FRAME is `on`. Any other value, or no value, means off. */
export function knowledgeEnabled(): boolean {
  return (process.env.OPENKNOWLEDGE_FRAME ?? '').trim().toLowerCase() === 'on';
}

/** The OpenKnowledge URL, or null when the switch is off, or the URL is empty or not an http(s) URL. */
export function knowledgeUrl(): string | null {
  if (!knowledgeEnabled()) return null;
  const raw = (process.env.OPENKNOWLEDGE_URL ?? '').trim();
  if (raw === '') return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}
