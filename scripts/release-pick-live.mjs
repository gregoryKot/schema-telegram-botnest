// Живой GitHub API для scripts/release-pick.mjs (вынесено, чтобы файл не пух).
import { CI_EVENTS, deployedFromMessage } from './release-pick.mjs';

async function api(path) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
    },
    signal: AbortSignal.timeout(30_000),
  });
  // Ветки нет: GitHub отвечает 422 на /commits/<ветка>, а не 404.
  if (res.status === 404 || res.status === 422) return null;
  if (!res.ok) throw new Error(`GitHub API ${path}: ${res.status}`);
  return res.json();
}

export async function loadLive() {
  const [commits, runs, tip] = await Promise.all([
    api('/commits?sha=main&per_page=100'),
    api('/actions/workflows/ci.yml/runs?branch=main&per_page=100'),
    api('/commits/production'),
  ]);
  return {
    commits: commits.map((c) => c.sha),
    dates: Object.fromEntries(commits.map((c) => [c.sha, c.commit?.committer?.date])),
    runs: runs.workflow_runs.filter((r) => CI_EVENTS.includes(r.event)).map((r) => ({ sha: r.head_sha, status: r.status, conclusion: r.conclusion })),
    deployed: deployedFromMessage(tip?.commit?.message),
    hold: /^Release-Hold: true$/m.test(tip?.commit?.message ?? ''),
    holdSince: tip?.commit?.committer?.date,
  };
}
