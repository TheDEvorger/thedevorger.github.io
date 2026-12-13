import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm, link, symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, sep} from 'node:path';
import {auditContent, contentAuditCli, parseContentJson} from '../scripts/validate-content.mjs';

const localized = value => ({en:value,tr:value,de:value});
const base = () => ({id:'fixture',publicationStatus:'approved',repositoryFullName:'TheDEvorger/Example',sourceUrl:'https://github.com/TheDEvorger/Example'});
const cv = () => ({...base(),titles:localized('Fixture CV'),summaries:localized('Test-only content'),sections:[{id:'section',headings:localized('Fixture'),texts:localized('Test-only content')}],pdfs:{en:'assets/cv/approved.pdf'}});
const glyph = () => ({...base(),names:localized('Fixture'),transliteration:'x',version:'test-fixture',asset:'assets/glyphs/approved.png'});
const document = data => ({schemaVersion:1,...data});
const snapshot = () => ({profile:{public_repos:1,followers:null},repos:[{name:'Example',description:'Fixture',language:'JavaScript',stargazers_count:null,forks_count:null,updated_at:'2026-01-01T00:00:00.000Z',archived:false,fork:false,private:false}],fetchedAt:'2026-01-01T00:00:00.000Z',complete:true,kind:'snapshot'});
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=','base64');
function pdf() {
  let body = '%PDF-1.4\n'; const offsets = [0];
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>','<< /Length 0 >>\nstream\n\nendstream'];
  for (const [index,object] of objects.entries()) { offsets.push(Buffer.byteLength(body)); body += `${index+1} 0 obj\n${object}\nendobj\n`; }
  const start = Buffer.byteLength(body);
  body += 'xref\n0 5\n0000000000 65535 f \n' + offsets.slice(1).map(value => `${String(value).padStart(10,'0')} 00000 n \n`).join('');
  return Buffer.from(body + `trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
}
async function fixture(t) {
  const parent = resolve(tmpdir()), root = await mkdtemp(join(parent,'nexus-content-audit-'));
  assert.ok(root.startsWith(parent+sep));
  const siteRoot = join(root,'site');
  await mkdir(join(siteRoot,'data'),{recursive:true});
  const write = async (path,value) => { const target=join(siteRoot,path); await mkdir(resolve(target,'..'),{recursive:true}); await writeFile(target,typeof value === 'object' && !Buffer.isBuffer(value) ? JSON.stringify(value) : value); };
  await write('data/github.json',snapshot());
  t.after(async()=>{assert.ok(root.startsWith(parent+sep));await rm(root,{recursive:true,force:true});});
  return {root,siteRoot,write};
}
const rejectsCode = (action,code) => assert.rejects(action,error=>error.code===code);

test('content gate accepts no owner content and does not mutate the public snapshot',async t=>{
  const {siteRoot,write}=await fixture(t);
  await write('index.html','<!doctype html><title>Fixture</title>');
  await write('src/future-project-module.mjs','export const value = 1;');
  const before=await readFile(join(siteRoot,'data/github.json'));
  assert.deepEqual(await auditContent({siteRoot}),{files:3,contentRecords:0,candidateRecords:0,projectBriefs:0,referencedAssets:0});
  assert.deepEqual(await readFile(join(siteRoot,'data/github.json')),before);
  await write('data/content.json',document({}));
  assert.equal((await auditContent({siteRoot})).contentRecords,0);
});

test('strict JSON detects duplicate decoded keys before approved schema parsing',()=>{
  assert.deepEqual(parseContentJson('{"a":[null,true,false,-2.5e+2,"escaped\\\"quote"],"b":{"a":1}}'),{a:[null,true,false,-250,'escaped"quote'],b:{a:1}});
  for(const text of ['{"publicationStatus":"draft","publicationStatus":"approved"}','{"en":"first","\\u0065n":"second"}'])assert.throws(()=>parseContentJson(text),error=>error.code==='JSON_DUPLICATE_KEY');
  for(const text of ['{"a":}', '[1,]', '{"a":1} false','"unterminated','01','\u0000'])assert.throws(()=>parseContentJson(text),error=>error.code==='JSON_ENCODING');
  assert.throws(()=>parseContentJson('['.repeat(66)+'0'+']'.repeat(66)),error=>error.code==='JSON_DEPTH');
});

test('present published drafts, unknown fields and missing current repository identities fail closed',async t=>{
  const {siteRoot,write}=await fixture(t);
  for(const value of [{cv:{...cv(),publicationStatus:'draft'}},{cv:{...cv(),repositoryFullName:'Foreign/Example'}},{cv:{...cv(),repositoryFullName:'TheDEvorger/Missing'}},{cv:{...cv(),secret:'private'}}]){
    await write('data/content.json',document(value));
    await rejectsCode(()=>auditContent({siteRoot}),'CONTENT_SCHEMA');
  }
  await write('data/content.json','{"schemaVersion":1,"cv":null,"cv":null}');
  await rejectsCode(()=>auditContent({siteRoot}),'JSON_DUPLICATE_KEY');
});

test('snapshot contract rejects private, duplicate, malformed and hidden extra profile data',async t=>{
  const {siteRoot,write}=await fixture(t);
  for(const change of [raw=>{raw.repos[0].private=true;},raw=>{raw.repos.push(raw.repos[0]);},raw=>{raw.profile.email='not-public';},raw=>{raw.repos[0].description={secret:'not-public'};},raw=>{raw.fetchedAt='invalid';},raw=>{raw.profile=1;},raw=>{raw.complete=true;raw.profile.public_repos=2;},raw=>{raw.repos[0].pushed_at='invalid';},raw=>{raw.repos[0].pushed_at=1;}]){
    const raw=snapshot();change(raw);await write('data/github.json',raw);
    await rejectsCode(()=>auditContent({siteRoot}),'SNAPSHOT_SCHEMA');
  }
  const pushed=snapshot();pushed.repos[0].pushed_at='2026-01-02T00:00:00Z';await write('data/github.json',pushed);
  assert.equal((await auditContent({siteRoot})).contentRecords,0);
  const partial=snapshot();partial.complete=false;partial.profile.public_repos=2;await write('data/github.json',partial);
  assert.equal((await auditContent({siteRoot})).contentRecords,0);
});

test('referenced real PDF and raster assets pass; external candidates are checked without copying content',async t=>{
  const {root,siteRoot,write}=await fixture(t);
  await write('assets/cv/approved.pdf',pdf());await write('assets/glyphs/approved.png',PNG);
  const candidate=join(root,'approved-content.json');
  await writeFile(candidate,JSON.stringify(document({cv:cv(),glyphs:[glyph()]})));
  const result=await auditContent({siteRoot,contentFile:candidate});
  assert.equal(result.candidateRecords,2);assert.equal(result.contentRecords,0);assert.equal(result.referencedAssets,2);
  await assert.rejects(readFile(join(siteRoot,'data/content.json')),error=>error.code==='ENOENT');
  await write('data/content.json',document({cv:cv(),glyphs:[glyph()]}));
  assert.equal((await auditContent({siteRoot,contentFile:candidate})).contentRecords,2);
  await rejectsCode(()=>auditContent({siteRoot,contentFile:join(siteRoot,'data/content.json')}),'CANDIDATE_MUST_STAY_OUTSIDE_SITE');
});

test('missing, orphaned and repeated content assets cannot enter the site artifact',async t=>{
  const {siteRoot,write}=await fixture(t);
  await write('data/content.json',document({cv:cv()}));
  await rejectsCode(()=>auditContent({siteRoot}),'ASSET_MISSING');
  await write('assets/cv/approved.pdf',pdf());
  await write('assets/glyphs/extra.png',PNG);
  await rejectsCode(()=>auditContent({siteRoot}),'ASSET_UNREFERENCED');
  await write('data/content.json',document({glyphs:[{...glyph(),asset:'assets/glyphs/extra.png'}, {...glyph(),id:'other',asset:'assets/glyphs/extra.png'}],cv:cv()}));
  await rejectsCode(()=>auditContent({siteRoot}),'ASSET_REFERENCE_DUPLICATE');
});

test('path policy blocks private drafts and arbitrary JSON without freezing runtime module filenames',async t=>{
  for(const path of ['.env','assets/cv-draft.pdf','data/private.json','data/unknown.json','src/credentials.txt','docs/notes.html']){
    const {siteRoot,write}=await fixture(t);await write(path,'sensitive fixture');
    await assert.rejects(auditContent({siteRoot}),error=>['PRIVATE_OR_UNSAFE_PATH','UNAPPROVED_FILE','UNAPPROVED_DIRECTORY'].includes(error.code));
  }
});

test('file hardlinks and directory links fail rather than expanding the publication boundary',async t=>{
  const hard=await fixture(t);await hard.write('assets/linked.png',PNG);
  await link(join(hard.siteRoot,'assets/linked.png'),join(hard.root,'outside.png'));
  await rejectsCode(()=>auditContent({siteRoot:hard.siteRoot}),'FILE_LINK_OR_TYPE');
  const directory=await fixture(t);await mkdir(join(directory.root,'outside'));
  await mkdir(join(directory.siteRoot,'assets'));
  await symlink(join(directory.root,'outside'),join(directory.siteRoot,'assets/alias'),process.platform==='win32'?'junction':'dir');
  await rejectsCode(()=>auditContent({siteRoot:directory.siteRoot}),'FILE_LINK_OR_TYPE');
});

test('asset signatures reject extension spoofing, truncated PNG and active PDF features',async t=>{
  const {siteRoot,write}=await fixture(t);
  await write('data/content.json',document({cv:cv(),glyphs:[glyph()]}));
  await write('assets/cv/approved.pdf',pdf());
  for(const bytes of [Buffer.from('<script>fixture</script>'),PNG.subarray(0,PNG.length-10)]){
    await write('assets/glyphs/approved.png',bytes);
    await assert.rejects(auditContent({siteRoot}),error=>['ASSET_SIGNATURE','ASSET_STRUCTURE'].includes(error.code));
  }
  await write('assets/glyphs/approved.png',PNG);
  await write('assets/cv/approved.pdf',Buffer.from('%PDF-1.4\n1 0 obj << /OpenAction /JavaScript >> endobj\n%%EOF\n'));
  await rejectsCode(()=>auditContent({siteRoot}),'PDF_ACTIVE_CONTENT');
});

test('glyph PNG metadata is refused before it can expose source text or EXIF',async t=>{
  const {siteRoot,write}=await fixture(t);
  await write('data/content.json',document({glyphs:[glyph()]}));
  const text=Buffer.from('Author\0private fixture');const chunk=Buffer.alloc(text.length+12);chunk.writeUInt32BE(text.length);chunk.write('tEXt',4);text.copy(chunk,8);
  await write('assets/glyphs/approved.png',Buffer.concat([PNG.subarray(0,-12),chunk,PNG.subarray(-12)]));
  await rejectsCode(()=>auditContent({siteRoot}),'ASSET_PRIVATE_METADATA');
});

test('every raster asset refuses text, EXIF, XMP and C2PA metadata, not only glyphs',async t=>{
  const {siteRoot,write}=await fixture(t);
  const pngChunk=(type,text)=>{const data=Buffer.from(text);const chunk=Buffer.alloc(data.length+12);chunk.writeUInt32BE(data.length);chunk.write(type,4);data.copy(chunk,8);return chunk;};
  for(const type of ['tEXt','caBX']){
    await write('assets/decor.png',Buffer.concat([PNG.subarray(0,-12),pngChunk(type,'Author\0private fixture'),PNG.subarray(-12)]));
    await rejectsCode(()=>auditContent({siteRoot}),'ASSET_PRIVATE_METADATA');
  }
  await write('assets/decor.png',PNG);
  const riffChunk=(type,data)=>{const chunk=Buffer.alloc(8+data.length+(data.length%2));chunk.write(type,0,'ascii');chunk.writeUInt32LE(data.length,4);data.copy(chunk,8);return chunk;};
  const webp=chunks=>{const body=Buffer.concat([Buffer.from('WEBP'),...chunks]);const head=Buffer.alloc(8);head.write('RIFF');head.writeUInt32LE(body.length,4);return Buffer.concat([head,body]);};
  const image=riffChunk('VP8L',Buffer.from([0x2f,0,0,0,0]));
  for(const type of ['EXIF','XMP ','C2PA']){
    await write('assets/decor.webp',webp([image,riffChunk(type,Buffer.from('private fixture'))]));
    await rejectsCode(()=>auditContent({siteRoot}),'ASSET_PRIVATE_METADATA');
  }
  await write('assets/decor.webp',webp([image]));
  const jpeg=segment=>Buffer.from([0xff,0xd8,...segment,0xff,0xda,0,2,0,0xff,0xd9]);
  for(const marker of [0xe1,0xeb,0xfe]){
    await write('assets/decor.jpg',jpeg([0xff,marker,0,8,...Buffer.from('Exif\0\0')]));
    await rejectsCode(()=>auditContent({siteRoot}),'ASSET_PRIVATE_METADATA');
  }
  await write('assets/decor.jpg',jpeg([0xff,0xdb,0,3,0]));
  assert.equal((await auditContent({siteRoot})).contentRecords,0);
});

test('SVG assets cannot contain active elements, events or external resource references',async t=>{
  const {siteRoot,write}=await fixture(t);
  for(const text of ['<svg><script>fixture</script></svg>','<svg onload="fixture()"></svg>','<svg><image href="https://example.test/beacon"/></svg>']){
    await write('assets/illustration.svg',text);await rejectsCode(()=>auditContent({siteRoot}),'SVG_ACTIVE_OR_EXTERNAL');
  }
  await write('assets/illustration.svg','<svg xmlns="http://www.w3.org/2000/svg"><rect fill="url(#local)"/></svg>');
  assert.equal((await auditContent({siteRoot})).files,2);
});

test('demos require reviewed origins from CLI/config and cannot infer approval from their own URL',async t=>{
  const {siteRoot,write}=await fixture(t);
  const demo={...base(),slug:'fixture-demo',titles:localized('Fixture demo'),summaries:localized('Test only'),type:'demo',status:'prototype',sourceLocale:'en',demoUrl:'https://demo.example.test/demo'};
  await write('data/content.json',document({laboratory:[demo]}));
  await rejectsCode(()=>auditContent({siteRoot}),'CONTENT_SCHEMA');
  assert.equal((await auditContent({siteRoot,demoOrigins:['https://demo.example.test']})).contentRecords,1);
});

test('project evidence data receives its dedicated current-catalogue schema validation',async t=>{
  const {siteRoot,write}=await fixture(t);
  await write('data/project-evidence.json',{schemaVersion:1,projects:[]});
  assert.equal((await auditContent({siteRoot})).projectBriefs,0);
  await write('data/project-evidence.json',{schemaVersion:1,projects:[],private:'hidden'});
  await rejectsCode(()=>auditContent({siteRoot}),'PROJECT_EVIDENCE_SCHEMA');
});

test('CLI reports only counts and error codes, without candidate paths or secret values',async t=>{
  const {root,siteRoot,write}=await fixture(t);
  const output=[],errors=[];
  const io={stdout:value=>output.push(value),stderr:value=>errors.push(value)};
  assert.equal(await contentAuditCli(['--site-root',siteRoot],io),0);
  assert.match(output[0],/0 public content records/);
  assert.equal(output[0].includes(siteRoot),false);
  const candidate=join(root,'private-owner-document.json');
  await writeFile(candidate,JSON.stringify({token:'ghp_'+'A'.repeat(36)}));
  assert.equal(await contentAuditCli(['--site-root',siteRoot,'--content',candidate],io),1);
  assert.equal(errors[0],'Content audit failed [CREDENTIAL_PATTERN]');
  assert.equal(errors[0].includes(candidate),false);assert.equal(errors[0].includes('AAAA'),false);
  assert.equal(await contentAuditCli(['--unknown','private-value'],io),1);
  assert.equal(errors[1],'Content audit failed [CLI_OPTIONS]');
  await write('assets/glyphs/oversized.png',Buffer.alloc(8*1024*1024+1));
  await rejectsCode(()=>auditContent({siteRoot}),'ASSET_UNREFERENCED');
});
