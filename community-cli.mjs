import {readFileSync, statSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {loadCommunity, recordCommunity, recordCommunityBatch, backupCommunity} from './community-store.mjs';
import {replay, replayAt, publicationPreview, aggregate, coverage, activeRecords, adoptBuild, shareProfile,
  auditTrail, detectConflicts, compareBuilds, importSharedBuild} from './community.mjs';
const help = `Usage: node community-cli.mjs STORE.private.json COMMAND [ARG]
  event REQUEST.json       Append one validated event
  batch REQUEST.json       Append 1–100 events atomically
  list                     Inspect local derived state and revision history
  audit                    Full raw event log and derived decision history
  filter REQUEST.json      Match submission fields
  conflicts                Show current approved conflicting claims
  preview YYYY-MM-DD       Preview and semantically validate publication
  aggregate REQUEST.json   Exact-scope rating/trade summary
  coverage YYYY-MM-DD      Aggregate community coverage
  builds YYYY-MM-DD        Browse eligible published shared builds
  build-share REQUEST.json Prepare whitelisted shareable profile
  build-import REQUEST.json Submit imported envelope for review
  build-export REQUEST.json Export a published build to a new file or stdout
  build-compare REQUEST.json Compare two published build IDs
  adopt REQUEST.json       Return profiles with a new inactive build by default
  backup DEST.private.json Write validated backup without overwriting
See PHASE5.md for request schemas. No network or authenticated roles.`;
function read(p) {
  if (!p || statSync(p).size > 1024 * 1024) throw Error('Request missing or exceeds 1 MiB');
  return JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
}
function output(path, value) {
  if (!path.endsWith('.private.json')) throw Error('Output must have .private.json suffix');
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', {flag:'wx', mode:0o600});
}
export function main(args) {
  if (args.length === 1 && args[0] === '--help') { console.log(help); return; }
  const [path, cmd, arg, ...extra] = args;
  if (!path || !cmd || extra.length) throw Error(help);
  const noArg = ['list','audit','conflicts'];
  if (noArg.includes(cmd) ? arg !== undefined : arg === undefined) throw Error(help);
  const log = loadCommunity(path), state = replay(log);
  const at = date => replayAt(log, date);
  const build = (id,date) => {const b = activeRecords(at(date),date).find(s=>s.id===id&&s.type==='build');if(!b)throw Error('Build not actively published');return b;};
  let result;
  switch (cmd) {
    case 'event': result = recordCommunity(path,read(arg)); break;
    case 'batch': result = recordCommunityBatch(path,read(arg)); break;
    case 'list': result = state; break;
    case 'audit': result = {log,decisions:auditTrail(log)}; break;
    case 'conflicts': result = detectConflicts(Object.values(state.submissions).filter(s=>s.status==='APPROVED')); break;
    case 'filter': { const q=read(arg); if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!['type','status','target','gameVersion','contributor'].includes(k)))throw Error('Invalid filter');result=Object.values(state.submissions).filter(s=>Object.entries(q).every(([k,v])=>s[k]===v));break; }
    case 'preview': result=publicationPreview(state,arg);break;
    case 'aggregate': {const q=read(arg);result=aggregate(at(q.asOf),q);break;}
    case 'coverage': result=coverage(at(arg),arg);break;
    case 'builds': result=activeRecords(at(arg),arg).filter(s=>s.type==='build');break;
    case 'build-share': {const q=read(arg);result=shareProfile(q.profile,q.description,q.publicName);break;}
    case 'build-import': {const q=read(arg),data=importSharedBuild(q.envelope,q.submission);result=recordCommunity(path,{action:'submit',actor:data.contributor,at:data.submittedAt,data});break;}
    case 'build-export': {const q=read(arg),b=build(q.id,q.asOf);result={schemaVersion:1,id:b.id,gameVersion:b.gameVersion,author:b.origin?.author??b.contributor,sourceIds:b.sourceIds,build:b.payload};if(q.output)output(q.output,result);break;}
    case 'build-compare': {const q=read(arg);result=compareBuilds(build(q.left,q.asOf).payload,build(q.right,q.asOf).payload);break;}
    case 'adopt': {const q=read(arg),b=build(q.id,q.asOf);result=adoptBuild(b.payload,q.profiles,q.newId,{activate:q.activate});if(q.output)output(q.output,result);break;}
    case 'backup': result=backupCommunity(path,arg);break;
    default: throw Error(help);
  }
  console.log(JSON.stringify(result,null,2));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))try{main(process.argv.slice(2))}catch(e){console.error('Community operation failed:',e.message);process.exitCode=1;}
