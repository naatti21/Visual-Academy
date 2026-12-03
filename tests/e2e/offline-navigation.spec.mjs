import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

test('successful unrelated pages cannot replace the offline app home or 00B', async ({page})=>{
  const scope='/Visual-Academy/';
  const types={html:'text/html',css:'text/css',js:'application/javascript',png:'image/png',webmanifest:'application/manifest+json'};
  let offline=false, homeUnavailable=false;
  const server=createServer(async(req,res)=>{
    if(offline){req.socket.destroy();return;}
    const path=new URL(req.url,'http://localhost').pathname;
    if(path===scope+'docs/' || path===scope+'nested/lessons/00b.html'){
      res.writeHead(200,{'Content-Type':'text/html'}).end('<h1>Unrelated HTML</h1>');
      return;
    }
    const asset=path===scope?'index.html':path.slice(scope.length);
    if(!['index.html','styles.css','app.js','sw.js','lessons/00b.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].includes(asset)){
      res.writeHead(404).end();return;
    }
    if(homeUnavailable && asset==='index.html'){res.writeHead(503).end('Temporarily unavailable');return;}
    const body=await readFile(new URL('../../'+asset,import.meta.url));
    res.writeHead(200,{'Content-Type':types[asset.split('.').at(-1)]}).end(body);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const url='http://127.0.0.1:'+server.address().port+scope;
    await page.goto(url);
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
    await expect(page.locator('#scene')).toBeVisible();
    for(const path of ['docs/','nested/lessons/00b.html']){
      const response=await page.goto(url+path);
      expect(response.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText('Unrelated HTML');
    }
    homeUnavailable=true;
    const failure=await page.goto(url);
    expect(failure.status()).toBe(503);
    offline=true;
    await page.goto(url+'index.html?lang=fi');
    await expect(page.locator('#scene')).toBeVisible({timeout:4000});
    await page.goto(url+'lessons/00b.html?lang=en');
    await expect(page.locator('h1')).toContainText('What does an edit reveal');
    await page.goto(url);
    await expect(page.locator('#scene')).toBeVisible();
  }finally{
    await new Promise((resolve,reject)=>{
      server.close(error=>error?reject(error):resolve());
      server.closeAllConnections();
    });
  }
});
