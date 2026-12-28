// Checks every link marked with `data-check` in the two pages and prints a Markdown report.
// Exit codes: 0 = all fine, 1 = broken links, 2 = the check itself failed.
import { readFile } from 'node:fs/promises';

const PAGES = ['index.html', 'it/index.html'];
const ATTEMPTS = 3;
const RETRY_DELAY_MS = 10_000;
const TIMEOUT_MS = 20_000;

const root = new URL('../', import.meta.url);
const bareHost = (url) => new URL(url).hostname.replace(/^www\./, '');

async function findProblem(url) {
  let problem;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; portfolio-link-check)' },
      });
      await response.body?.cancel();
      if (!response.ok) problem = `HTTP ${response.status}`;
      else if (bareHost(response.url) !== bareHost(url)) problem = `redirects to ${response.url}`;
      // The Chrome Web Store answers 200 for removed extensions, but on this placeholder path.
      else if (response.url.includes('/detail/empty-title/')) problem = 'extension not found in the store';
      else return null;
    } catch (error) {
      problem = error.cause?.code ?? error.cause?.message ?? error.message;
    }
    if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
  return problem;
}

try {
  const links = new Set();
  for (const page of PAGES) {
    const html = await readFile(new URL(page, root), 'utf8');
    const found = [...html.matchAll(/<a\b[^>]*\bdata-check\b[^>]*\bhref="([^"]+)"/g)];
    if (found.length === 0) throw new Error(`No links to check in ${page}`);
    for (const [, url] of found) links.add(url);
  }

  const results = await Promise.all(
    [...links].map(async (url) => ({ url, problem: await findProblem(url) })),
  );
  const broken = results.filter((result) => result.problem);

  console.error(`Checked ${links.size} links, ${broken.length} broken.`);
  for (const { url, problem } of broken) console.log(`- ${url}: ${problem}`);
  process.exitCode = broken.length > 0 ? 1 : 0;
} catch (error) {
  console.error(error);
  process.exitCode = 2;
}
