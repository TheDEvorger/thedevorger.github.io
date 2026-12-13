import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const siteRoot=fileURLToPath(new URL('../site/',import.meta.url)).replace(/[\\/]$/,'');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.pdf':'application/pdf','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};

export function createPreviewServer() {
  return createServer(async(req,res)=>{
    const send=(status,type,body)=>{res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:body);};
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'}).end();return;}
    try{
      const url=new URL(req.url,'http://localhost');
      const path=resolve(siteRoot,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
      if(!path.startsWith(siteRoot+sep)||!types[extname(path)])throw Error('Missing site resource');
      send(200,types[extname(path)],await readFile(path));
    }catch{
      try{send(404,types['.html'],await readFile(resolve(siteRoot,'404.html')));}
      catch{send(404,types['.txt'],'Not found');}
    }
  });
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  createPreviewServer().listen(4173,'127.0.0.1',()=>console.log('Nexus: http://localhost:4173'));
}
