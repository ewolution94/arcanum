/* The only four things the app asks the server for. Nothing readable goes out. */

export type Span = 'hour' | 'day' | 'week';
export type Head = { state: 'sealed'; pass: boolean; expires: number } | { state: 'gone' };
export type Made = { id: string; owner: string; expires: number };
export type Taken = { state: 'open'; blob: string; iv: string; pass: boolean } | { state: 'gone' };
export type Status =
  | { id: string; state: 'sealed'; expires: number }
  | { id: string; state: 'opened'; opened: number }
  | { id: string; state: 'expired'; expires: number }
  | { id: string; state: 'gone' };

const json = async (res: Response) => {
  const body = await res.json().catch(() => null);
  return body as any;
};

export async function make(body: { blob: string; iv: string; pass: boolean; span: Span }): Promise<Made> {
  const res = await fetch('/api/secrets', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`make failed: ${res.status}`);
  return json(res);
}

export async function head(id: string): Promise<Head> {
  const res = await fetch(`/api/s/${id}`, { headers: { accept: 'application/json' } });
  const body = await json(res);
  return body?.state === 'sealed' ? body : { state: 'gone' };
}

export async function open(id: string): Promise<Taken> {
  const res = await fetch(`/api/s/${id}/open`, { method: 'POST' });
  const body = await json(res);
  return body?.state === 'open' ? body : { state: 'gone' };
}

export async function status(items: { id: string; owner: string }[]): Promise<Status[]> {
  if (!items.length) return [];
  const res = await fetch('/api/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) return [];
  return (await json(res))?.items ?? [];
}

/* Not under /api/s/: that prefix is open to readers at the edge, and this is the owner's alone. */
export async function withdraw(id: string, owner: string): Promise<void> {
  await fetch('/api/withdraw', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, owner }),
  });
}
