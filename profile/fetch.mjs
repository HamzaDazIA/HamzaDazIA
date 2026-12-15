import { readFile, mkdir, writeFile } from 'node:fs/promises';
const config = JSON.parse((await readFile(new URL('./config.json', import.meta.url), 'utf8')).replace(/^\uFEFF/, ''));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('GITHUB_TOKEN is not set; keeping cached data. Rendered cards clearly label missing data.'); process.exit(0); }
const now = new Date(), from = new Date(now);
from.setUTCFullYear(from.getUTCFullYear()-1);
async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', { method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json', 'User-Agent':'profile-cards' }, body:JSON.stringify({query,variables}) });
  if (!res.ok) throw new Error(`GitHub returned HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map(e=>e.message).join('; '));
  return json.data;
}
const data = await graphql(`query($login:String!, $from:DateTime!, $to:DateTime!) {
 user(login:$login) { login followers { totalCount }
 contributionsCollection(from:$from,to:$to) {
 totalCommitContributions totalPullRequestContributions totalIssueContributions
 contributionCalendar { totalContributions weeks { contributionDays { date contributionCount weekday } } }
 } } }`, {login:config.username,from:from.toISOString(),to:now.toISOString()});
if (!data.user) throw new Error('GitHub user not found');
let cursor=null, repos=[], hasNext=true;
while (hasNext) {
 const page=await graphql(`query($login:String!, $cursor:String) { user(login:$login) {
 repositories(first:100,after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false) {
 pageInfo { hasNextPage endCursor } nodes { name stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}) { edges { size node { name color } } } }
 } } }`,{login:config.username,cursor});
 const result=page.user.repositories; repos.push(...result.nodes); hasNext=result.pageInfo.hasNextPage; cursor=result.pageInfo.endCursor;
}
const languages=new Map();
for(const repo of repos) for(const e of repo.languages.edges) {
 const old=languages.get(e.node.name)||{name:e.node.name,color:e.node.color||'#E1141A',size:0}; old.size+=e.size; languages.set(e.node.name,old);
}
const c=data.user.contributionsCollection;
const output={username:config.username,fetchedAt:now.toISOString(),from:from.toISOString(),to:now.toISOString(),source:'GitHub GraphQL API',
stats:{commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,stars:repos.reduce((s,r)=>s+r.stargazerCount,0),repos:repos.length,followers:data.user.followers.totalCount},
calendar:c.contributionCalendar,languages:[...languages.values()].sort((a,b)=>b.size-a.size)};
await mkdir(new URL('./data/',import.meta.url),{recursive:true});
await writeFile(new URL('./data/github.json',import.meta.url),JSON.stringify(output,null,2)+'\n');
console.log(`Fetched public activity for ${config.username}; ${repos.length} owned, non-fork repositories.`);
