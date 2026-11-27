/* npm run deploy: publish Life list to Cloudflare (lifelist.robmakes.app) with the live version
   stamped as <commits>-<sha>, so a crash report names the exact commit. Refuses uncommitted changes.
   It uploads a stamped copy of the site files (.deploy/site); the files in the repo are never changed. */
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const SITE = ['index.html', 'app-reporter.js', 'manifest.webmanifest', 'sw.js', 'icons'];
const sh = cmd => execSync(cmd, { encoding:'utf8' }).trim();
const dry = process.argv.includes('--dry-run');
if(!dry && sh('git status --porcelain')){ console.error('Commit first: the live version is named after a commit.'); process.exit(1); }
const version = sh('git rev-list --count HEAD') + '-' + sh('git rev-parse --short=7 HEAD');

fs.rmSync('.deploy', { recursive:true, force:true });
for(const f of SITE) fs.cpSync(f, '.deploy/site/' + f, { recursive:true });
const page = '.deploy/site/index.html';
const html = fs.readFileSync(page, 'utf8');
if(!html.includes('data-version="0-dev"')){ console.error('index.html has no data-version="0-dev" to stamp.'); process.exit(1); }
fs.writeFileSync(page, html.replace('data-version="0-dev"', `data-version="${version}"`));

execSync(`npx wrangler deploy --assets .deploy/site${dry ? ' --dry-run --outdir .deploy/dry' : ''}`, { stdio:'inherit' });
console.log(dry ? '\nDry run: nothing went live.' : '\nLive as version ' + version);
