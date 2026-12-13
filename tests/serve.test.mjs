import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewServer} from '../scripts/serve.mjs';
test('preview serves site, real styled 404, HEAD and rejects source/tool paths',async()=>{
  const server=createPreviewServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const base=`http://127.0.0.1:${server.address().port}`;
    const page=await fetch(base);assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
    for(const path of ['/missing/deep/url','/.env','/.git/config','/PROJECT.md','/..%2fPROJECT.md','/%5c..%5cPROJECT.md','/%ZZ']){
      const result=await fetch(base+path);assert.equal(result.status,404,path);assert.match(await result.text(),/data-i="notFound"/);
    }
    const head=await fetch(base+'/404.html',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
    assert.equal((await fetch(base,{method:'POST'})).status,405);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
