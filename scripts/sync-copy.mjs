import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function normalize(raw) {
  const limits = { headline: 60, accent: 60, description: 350, proposal: 38, claim: 24, whatsapp: 24 };
  if (raw.length > 8192) throw Error('Oversized copy');
  const data = JSON.parse(raw);
  if (!data || Object.keys(data).length !== Object.keys(limits).length) throw Error('Invalid shape');
  const result = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = data[key];
    if (typeof value !== 'string' || !value.trim() || value.length > max ||
        /[<>\p{Cc}\p{Bidi_Control}]/u.test(value)) throw Error('Invalid field ' + key);
    result[key] = value.trim();
  }
  return JSON.stringify(result, null, 2) + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { COPY_REPO, COPY_READ_TOKEN } = process.env;
  if (!/^inventusglobal\/[a-zA-Z0-9_.-]+$/.test(COPY_REPO) || !COPY_READ_TOKEN) throw Error('Missing source configuration');
  const response = await fetch('https://api.github.com/repos/' + COPY_REPO + '/contents/src/inventus.json?ref=main', {
    headers: { Authorization: 'Bearer ' + COPY_READ_TOKEN, Accept: 'application/vnd.github.raw+json' },
    redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error('Source fetch failed: ' + response.status);
  const next = normalize(await response.text());
  const file = 'src/inventus.json';
  if (normalize(readFileSync(file, 'utf8')) !== next) writeFileSync(file, next);
}
