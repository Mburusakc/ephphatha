// Publishes the two design prototypes to the public test preview, next to the current site's preview (root) and the
// redesign (nouveau/), which it never touches.
//   node scripts/publish.mjs              # build, check, copy into ../../ephphatha-preview/prot1 and prot2
//   node scripts/publish.mjs --publish    # same, then commit and push the preview repo
// Addresses: https://mjg-tech.github.io/ephphatha-preview/prot1/  and  .../prot2/   (live about a minute after a push)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');        // prototypes/
const SITE_REPO = join(ROOT, '..');                                       // ephphatha-site (private)
const REPO = join(SITE_REPO, '..', 'ephphatha-preview');                  // public preview repo (GitHub Pages)
const SKINS = ['prot1', 'prot2'];
const ORIGIN = /github\.com[:/]Mjg-tech\/ephphatha-preview(\.git)?$/i;
const BASE = 'https://mjg-tech.github.io/ephphatha-preview/';
const OWN_PATHS = [...SKINS, 'README.md'];                                // the only paths this script may change in the preview repo

const fail = msg => { console.error('publish: ' + msg); process.exit(1); };
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (...args) => run('git', args, REPO);

// 0. the target must be the real preview repo, on main
if (!existsSync(join(REPO, '.git'))) fail(`preview repo not found at ${REPO}`);
if (!ORIGIN.test(git('remote', 'get-url', 'origin'))) fail('the preview repo does not point at Mjg-tech/ephphatha-preview');
if (git('branch', '--show-current') !== 'main') fail('the preview repo is not on main');

// 1. build (the build has its own guards: prot2 is the live site — indexable, og:url on ephphatha.africa —
//    prot1 stays noindex + "[PROTOTYPE]"; no external resource but PostHog, no root-relative path)
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], { stdio: 'inherit' });

// 2. last check of what is about to be public: nothing here may be able to send data anywhere except PostHog analytics
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]);
for (const skin of SKINS) {
  const dir = join(ROOT, 'dist', skin);
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  const why = [];
  const live = skin === 'prot2';
  if (live) {
    if (/<title>\[PROTOTYPE\]/.test(html)) why.push('live page keeps the [PROTOTYPE] title');
    if (/name="robots"[^>]*noindex/.test(html)) why.push('live page is noindex');
    if (!html.includes('<meta property="og:url" content="https://ephphatha.africa/">')) why.push('og:url is not the live address');
  } else {
    if (!html.includes('<meta name="robots" content="noindex, nofollow">')) why.push('not noindex');
    if (!/<title>\[PROTOTYPE\] /.test(html)) why.push('title is not marked [PROTOTYPE]');
  }
  if (/api\.ephphatha\.africa/.test(html)) why.push('mentions the real back end');
  if (/\b(?:fetch|sendBeacon)\s*\(|new\s+(?:XMLHttpRequest|WebSocket|EventSource)\b/.test(html)) why.push('contains a network call');
  if (/<form\b[^>]*\baction\s*=/i.test(html)) why.push('a <form> has an action');
  if (/(?:src|href)="\/(?!\/)/.test(html)) why.push('root-relative path (breaks under /ephphatha-preview/)');
  const og = join(dir, 'assets', 'og-image.jpg');
  if (!existsSync(og)) why.push('share image missing (run: node scripts/og.mjs)');
  else if (statSync(og).size > 400 * 1024) why.push('share image over 400 KB');
  const odd = files(dir).filter(f => /\.(?:map|env|pem|key|log|ts|tsx|md)$/i.test(f));
  if (odd.length) why.push('unexpected files: ' + odd.join(', '));
  if (why.length) fail(`${skin}: ${why.join('; ')}`);
}

// 3. copy into the preview repo (only prot1/ and prot2/; the rest of the repo is left as it is)
for (const skin of SKINS) {
  const target = join(REPO, skin);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(ROOT, 'dist', skin), target, { recursive: true });
  console.log(`copied to ${target}`);
}

if (process.argv.includes('--publish')) {
  const dirty = run('git', ['status', '--porcelain', '--', '.'], SITE_REPO).split('\n').filter(l => l && !/(^|\s)(?:\.\/)?prototypes\/dist\//.test(l));
  if (dirty.some(l => /prototypes\//.test(l))) fail('uncommitted changes in prototypes/ of the private repo: commit them first, so the preview matches a known commit');
  git('add', '-A', '--', ...OWN_PATHS);
  if (!git('status', '--porcelain', '--', ...OWN_PATHS)) { console.log('nothing to publish: the preview is already up to date'); process.exit(0); }
  const head = run('git', ['log', '-1', '--format=%h %s'], SITE_REPO);
  git('commit', '-m', `Design prototypes (prot1, prot2) from ephphatha-site ${head}`, '--', ...OWN_PATHS);
  git('push', 'origin', 'main');
  for (const skin of SKINS) console.log(`pushed: ${BASE}${skin}/`);
  console.log('(live in about a minute)');
}
