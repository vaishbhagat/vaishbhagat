// Reads public GitHub data through the GraphQL API and writes profile/data/github.json.
// Forked repositories are left out. Without GITHUB_TOKEN it exits cleanly with no error.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CFG = JSON.parse(await readFile(path.join(HERE, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN set, so nothing was fetched. Cards will keep using sample data.');
  process.exit(0);
}

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API error: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const login = CFG.username;

const main = await gql(
  `query($login: String!) {
    user(login: $login) {
      name
      createdAt
      followers { totalCount }
      pullRequests(first: 1) { totalCount }
      issues(first: 1) { totalCount }
      repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: { field: STARGAZERS, direction: DESC }) {
        totalCount
        nodes {
          name
          url
          description
          stargazerCount
          primaryLanguage { name }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name } }
          }
        }
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`,
  { login },
);

const user = main.user;
if (!user) throw new Error(`No GitHub user named ${login}`);

// Commits are counted year by year, because the API limits each contribution query to one year.
const startYear = new Date(user.createdAt).getUTCFullYear();
const nowYear = new Date().getUTCFullYear();
const years = [];
for (let y = startYear; y <= nowYear; y++) years.push(y);
const yearQuery = `query($login: String!) { user(login: $login) { ${years
  .map(
    (y) =>
      `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { totalCommitContributions }`,
  )
  .join('\n')} } }`;
const yearData = await gql(yearQuery, { login });
const commits = years.reduce((sum, y) => sum + (yearData.user[`y${y}`]?.totalCommitContributions ?? 0), 0);

const repos = user.repositories.nodes; // already non-fork
const stars = repos.reduce((sum, r) => sum + r.stargazerCount, 0);

const langSizes = new Map();
for (const r of repos) {
  for (const e of r.languages.edges) {
    langSizes.set(e.node.name, (langSizes.get(e.node.name) ?? 0) + e.size);
  }
}
const languages = [...langSizes.entries()]
  .map(([name, size]) => ({ name, size }))
  .sort((a, b) => b.size - a.size);

const calendar = user.contributionsCollection.contributionCalendar.weeks
  .flatMap((w) => w.contributionDays)
  .map((d) => ({ date: d.date, count: d.contributionCount }));

const out = {
  source: 'github',
  fetchedAt: new Date().toISOString(),
  login,
  since: user.createdAt,
  followers: user.followers.totalCount,
  totals: {
    commits,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.repositories.totalCount,
  },
  languages,
  calendar,
};

await mkdir(path.join(HERE, 'data'), { recursive: true });
await writeFile(path.join(HERE, 'data', 'github.json'), JSON.stringify(out, null, 2));
console.log(
  `Saved profile/data/github.json: ${commits} commits, ${out.totals.prs} PRs, ${out.totals.issues} issues, ${stars} stars, ${out.totals.repos} repos, ${calendar.length} days.`,
);
