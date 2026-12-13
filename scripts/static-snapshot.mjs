import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseSnapshot} from '../site/src/model.mjs';

const START='<!-- nexus:snapshot:start -->',END='<!-- nexus:snapshot:end -->';
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

/** Build-time progressive enhancement: only validated public snapshot metadata. */
export function staticSnapshot(html,raw) {
  const snapshot=parseSnapshot(raw);
  const start=html.indexOf(START),end=html.indexOf(END);
  if(start<0||end<start||html.indexOf(START,start+START.length)>=0||html.indexOf(END,end+END.length)>=0)throw Error('Invalid static snapshot markers');
  const timestamp=snapshot.fetchedAt?`<time datetime="${escape(snapshot.fetchedAt)}">${escape(snapshot.fetchedAt)}</time>`:'Unknown update time';
  const body=`${START}<div id="static-catalogue"><p>Saved public GitHub catalogue · ${timestamp}${snapshot.complete?'':' · Partial catalogue'}. Descriptions remain in their source language. <a href="https://github.com/TheDEvorger?tab=repositories">Browse current repositories on GitHub ↗</a></p><ul>${snapshot.repos.map(repo=>`<li><a href="${escape(repo.url)}">${escape(repo.name)}</a>${repo.language?' · '+escape(repo.language):''}${repo.description?' — '+escape(repo.description):''}</li>`).join('')}</ul></div>${END}`;
  let result=html.slice(0,start)+body+html.slice(end+END.length);
  const values={'repo-count':snapshot.profile.public_repos,'follower-count':snapshot.profile.followers,'star-count':snapshot.complete&&snapshot.repos.every(repo=>repo.stars!==null)?snapshot.repos.reduce((sum,repo)=>sum+repo.stars,0):null};
  for(const [id,value] of Object.entries(values))result=result.replace(new RegExp(`(<strong id="${id}"[^>]*>)[^<]*(</strong>)`),(_match,open,close)=>open+(value===null?'—':value.toLocaleString('en'))+close);
  return result;
}

export async function writeStaticSnapshot() {
  const target=new URL('../site/index.html',import.meta.url);
  const html=staticSnapshot(await readFile(target,'utf8'),JSON.parse(await readFile(new URL('../site/data/github.json',import.meta.url),'utf8')));
  const temp=new URL(`../site/.nexus-static-${randomUUID()}.tmp`,import.meta.url);
  try{await writeFile(temp,html,{encoding:'utf8',flag:'wx'});await rename(temp,target);}finally{await unlink(temp).catch(()=>{});}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)writeStaticSnapshot().catch(error=>{console.error(error.message);process.exitCode=1;});
