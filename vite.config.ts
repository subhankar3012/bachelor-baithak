import pages from './scripts/library.mjs';
import suggest from './netlify/functions/suggest.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { devPresencePlugin } from './src/server/devPresencePlugin';

export default defineConfig({
  plugins: [react(), devPresencePlugin(), {
    name:'library-pages',
    generateBundle(_,bundle){
      for(const [route,html] of pages){
        this.emitFile({type:'asset',fileName:route.slice(1)+'index.html',source:html});
      }
    },
    configureServer(server) {
      server.middlewares.use((req,res,next)=>{
        const html=pages.get(req.url?.split('?')[0].replace(/\/?$/,'/'));
        if(!html || req.method!=='GET')return next();
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
      });
      server.middlewares.use('/.netlify/functions/suggest', async (req,res)=>{
        if(req.method!=='POST'){res.writeHead(405).end();return;}
        let body='';
        for await(const chunk of req){
          body+=chunk;
          if(body.length>4096){res.writeHead(413).end();return;}
        }
        const result=await suggest(new Request('http://localhost/suggest',{
          method:'POST',body,headers:{'Content-Type':req.headers['content-type']||''}
        }));
        res.writeHead(result.status,{'Content-Type':'application/json'}).end(await result.text());
      });
    }
  }],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
});
