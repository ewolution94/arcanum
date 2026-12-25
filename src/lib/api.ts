/* Everything the app asks the server for. Nothing readable goes out. */

export type Span = 'hour' | 'day' | 'week';
export type Head = { state: 'sealed'; pass: boolean; expires: number } | { state: 'gone' };
export type Made = { id: string; owner: string; expires: number };
export type Taken = { state: 'open'; blob: string; iv: string; pass: boolean } | { state: 'gone' };
export type Status =
  | { id: string; state: 'sealed'; expires: number }
  | { id: string; state: 'opened'; opened: number }
  | { id: string; state: 'expired'; expires: number }
  | { id: string; state: 'gone' };

/** Nobody answered, or the answer was no answer: a dropped line, a restart, too many asks. Says nothing about the secret. */
export class NoAnswer extends Error {}
/** The sign-in in front of the create side ran out: Cloudflare Access answers with a way to its login. */
export class SignedOut extends Error {}

const json = async (res: Response) => {
  const body = await res.json().catch(() => null);
  return body as any;
};

export async function make(body: { blob: string; iv: string; pass: boolean; span: Span }): Promise<Made> {
  const made = await json(await owners('/api/secrets', body));
  if (typeof made?.id !== 'string' || typeof made.owner !== 'string') throw new NoAnswer('no id');
  return made;
}

/** A request to the create side. Access answers with a redirect once its sign-in has run out. */
async function owners(path: string, body: unknown): Promise<Response> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'manual',
  });
  if (res.type === 'opaqueredirect' || res.status === 403) throw new SignedOut();
  if (!res.ok) throw new NoAnswer(String(res.status));
  return res;
}

/** `gone` only when the server says so: anything else it answers is no answer about the secret. */
function known<T extends { state: string }>(body: T | null, state: T['state'], status: number): T | { state: 'gone' } {
  if (body?.state === state) return body;
  if (body?.state === 'gone') return { state: 'gone' };
  throw new NoAnswer(String(status));
}

export async function head(id: string): Promise<Head> {
  const res = await fetch(`/api/s/${id}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
  return known(await json(res), 'sealed', res.status) as Head;
}

const from = (reader: string) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reader }) });

/** `reader` is this page's own name: for a minute the server hands the block to it again, should the answer get lost. */
export async function open(id: string, reader: string): Promise<Taken> {
  const res = await fetch(`/api/s/${id}/open`, { ...from(reader), signal: AbortSignal.timeout(15_000) });
  return known(await json(res), 'open', res.status) as Taken;
}

/** It arrived: the server needn't keep it for the rest of the minute. */
export function got(id: string, reader: string) {
  fetch(`/api/s/${id}/got`, { ...from(reader), keepalive: true }).catch(() => {});
}

export async function status(items: { id: string; owner: string }[]): Promise<Status[]> {
  if (!items.length) return [];
  return (await json(await owners('/api/status', { items })))?.items ?? [];
}

/* Not under /api/s/: that prefix is open to readers at the edge, and this is the owner's alone. */
export async function withdraw(id: string, owner: string): Promise<{ state: 'gone' } | { state: 'opened'; opened: number }> {
  const body = await json(await owners('/api/withdraw', { id, owner }));
  return body?.state === 'opened' ? body : { state: 'gone' };
}
