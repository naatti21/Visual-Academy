import {appendFileSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const repo = 'naatti21/Visual-Academy';
const repoId = 1410776099;
const owner = u => u?.id === 245720731 && u.login === 'naatti21' && u.type === 'User';
// The owner-authorized Codex Connector uses the owner's User identity, not a bot.
// Verified from this repository's actual Codi comments (#19).
const approvedApp = app => app == null ||
  (app.id === 1144995 && app.slug === 'chatgpt-codex-connector');
const sha = value => /^[0-9a-f]{40}$/.test(value);
function requireSafe(ok) {
  if (!ok) throw Error('Review refused by pilot policy');
}

function authorizedComment(c) {
  return owner(c?.user) && c.author_association === 'OWNER' &&
    approvedApp(c.performed_via_github_app) && c.body === '@gemini-cli /review' &&
    c.created_at && c.created_at === c.updated_at;
}

export function accepts(e, attempt) {
  return attempt === '1' && e.action === 'created' && owner(e.sender) &&
    e.repository.id === repoId && e.repository.full_name === repo &&
    e.repository.private === false && !!e.issue.pull_request &&
    Number.isSafeInteger(e.issue.number) && Number.isSafeInteger(e.comment.id) &&
    authorizedComment(e.comment);
}

// Check live state in both privileged jobs. Never check out a PR ref.
export async function inspect(e, attempt, api) {
  requireSafe(accepts(e, attempt));
  const n = e.issue.number;
  const c = await api('/issues/comments/' + e.comment.id);
  requireSafe(authorizedComment(c) && c.id === e.comment.id &&
    c.issue_url === 'https://api.github.com/repos/' + repo + '/issues/' + n);
  const pr = await api('/pulls/' + n);
  requireSafe(pr.state === 'open' && owner(pr.user) && pr.base.ref === 'main' &&
    [pr.base, pr.head].every(r => r.repo?.id === repoId && r.repo.full_name === repo && sha(r.sha)));
  return pr;
}

// Only small public UI patches. No metadata, commits, messages, assets or PR configuration.
const allowed = /^(?:(?:app|trainer|sw)\.js|styles\.css|index\.html|lessons\/[a-z0-9_-]+\.html|tests\/(?:e2e\/)?[a-zA-Z0-9_.-]+\.(?:test|spec)\.mjs)$/;
const sensitive = /(?:api[_-]?key|access[_-]?token|password|secret|authorization|private key|bearer\s|https?:\/\/|[\w.+-]+@[\w.-]+\.[a-z]+|(?:\d[ ()+-]*){9}|[A-Za-z0-9_/-]{36,})/i;

export function payload(files, count) {
  requireSafe(Array.isArray(files) && files.length === count && count > 0 && count <= 8);
  const patches = files.map(f => {
    requireSafe(allowed.test(f.filename) && ['modified','added'].includes(f.status) &&
      typeof f.patch === 'string' && f.patch.startsWith('@@ ') &&
      !sensitive.test(f.patch) && !sensitive.test(f.filename));
    const lines = f.patch.split('\n');
    requireSafe(lines.filter(l => l.startsWith('+')).length === f.additions &&
      lines.filter(l => l.startsWith('-')).length === f.deletions);
    return {file:f.filename, diff:f.patch};
  });
  // Escape CLI file references, Markdown fences, and workflow output delimiters.
  const text = JSON.stringify(patches).replaceAll('@','\\u0040').replaceAll('`','\\u0060');
  requireSafe(Buffer.byteLength(text) <= 16000);
  return text;
}

export function comment(text, head) {
  requireSafe(sha(head) && typeof text === 'string' && text.trim() && text.length <= 4500 &&
    !sensitive.test(text) && !/[\p{Cc}\p{Cf}]/u.test(text.replace(/[\n\r\t]/g,'')));
  // Literal text, no mentions, commands, links, images or Markdown breakouts.
  const literal = text.trim().replaceAll('@','＠').replaceAll('`','ˋ');
  return 'Gemini CLI · ' + head + ' · Codi arvioi ehdotukset.\n\n````text\n' + literal + '\n````';
}

async function github(path, body) {
  const response = await fetch('https://api.github.com/repos/' + repo + path, {
    redirect:'error', method:body ? 'POST' : 'GET',
    headers:{Authorization:'Bearer ' + process.env.GH_TOKEN, Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28', 'Content-Type':'application/json'},
    body:body ? JSON.stringify({body}) : undefined
  });
  if (!response.ok) throw Error('GitHub API ' + (body ? 'POST' : 'GET') + ' status ' + response.status);
  return response.json();
}

export async function run(mode, event, env, api, output) {
  // GitHub expression equality ignores case. Enforce byte-exact command here.
  if (!accepts(event, env.GITHUB_RUN_ATTEMPT)) return;
  const current = () => inspect(event, env.GITHUB_RUN_ATTEMPT, api);
  const pr = await current();
  const n = event.issue.number;
  const revision = p => p.base.sha + ':' + p.head.sha;
  if (mode === 'prepare') {
    const files = await api('/pulls/' + n + '/files?per_page=100');
    const data = payload(files, pr.changed_files);
    requireSafe(revision(await current()) === revision(pr));
    output('revision=' + revision(pr) + '\npatch=' + data + '\n');
  } else {
    requireSafe(mode === 'publish' && revision(pr) === env.REVISION);
    await api('/issues/' + n + '/comments', comment(env.REVIEW, pr.head.sha));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run(process.argv[2], JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH)),
    process.env, github, data => appendFileSync(process.env.GITHUB_OUTPUT, data));
}
