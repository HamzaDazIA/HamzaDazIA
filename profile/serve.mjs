import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.'), port=Number(process.env.PORT||4173);
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
http.createServer(async(req,res)=>{
 try {
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const path=resolve(root,'.'+(pathname==='/'?'/profile/preview.html':pathname));
  if(!path.startsWith(root+sep)) {res.writeHead(403);res.end();return;}
  res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
  res.end(await readFile(path));
 } catch {res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Preview: http://127.0.0.1:${port}/`));
