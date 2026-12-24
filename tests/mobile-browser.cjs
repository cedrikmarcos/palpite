'use strict';
// Browser integration against the bundled assets; Capacitor native bridge is simulated.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.PALPITE_TEST_ROOT||path.join(__dirname,'..','www'));
const types={'.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.html':'text/html;charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try{
    const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[a-z0-9_-]+\.(js|css|html)$/i.test(file))throw Error('not found');
    const content=await fs.readFile(path.join(root,file));res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(content);
  }catch{res.writeHead(404);res.end()}
});
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.PALPITE_CHROMIUM?{executablePath:process.env.PALPITE_CHROMIUM}:{})});
    const contexts=[]; const errors=[];
    async function open(native=false){
      const ctx=await browser.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,timezoneId:native?'Asia/Tokyo':'America/Sao_Paulo'});
      contexts.push(ctx);
      const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(isNative=>{
        const NativeDate=Date,fixed=20813*86400000+10800000+2000;
        window.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}};
        if(isNative){window.__shared=[];window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>true,Plugins:{Share:{share:async data=>window.__shared.push(data)},Haptics:{impact:async()=>{}}}}}
      },native);
      await p.goto(url);await p.locator('#board button').first().waitFor();
      return {ctx,p};
    }
    const source=await open(), target=await open(true);
    const puzzle=async p=>p.evaluate('db.daily.id');
    assert.equal(await puzzle(source.p),await puzzle(target.p),'same daily across time zones');
    assert.ok(await target.p.locator('html').evaluate(el=>el.classList.contains('app-native')));
    await source.p.locator('#theme').click();
    await source.p.locator('#contrast').click();
    // Win a round in the isolated test context, and persist the exact result.
    await source.p.evaluate("for(const c of norm(bank[db.daily.id]))press(c);press('Enter')");
    const old=await source.p.evaluate(()=>localStorage.getItem('palpite-v1'));
    await source.p.locator('#progress').click();await source.p.locator('#progressExport').click();
    const backup=await source.p.locator('#progressCode').inputValue();assert.ok(backup);
    await target.p.locator('#progress').click();await target.p.locator('#progressCode').fill(backup);
    await Promise.all([target.p.waitForEvent('load'),target.p.locator('#progressImport').click()]);
    await target.p.locator('#board').waitFor();
    assert.deepEqual(JSON.parse(await target.p.evaluate(()=>localStorage.getItem('palpite-v1'))),JSON.parse(old));
    assert.equal(await target.p.evaluate(()=>localStorage.getItem('palpite-theme')),'light');
    assert.equal(await target.p.evaluate(()=>localStorage.getItem('palpite-contrast')),'1');
    assert.equal(await target.p.evaluate('db.run'),1);
    await target.p.locator('#share').click();
    const shared=await target.p.evaluate(()=>window.__shared);
    assert.equal(shared.length,1);assert.match(shared[0].text,/🟩🟩🟩🟩🟩/u);
    // Already-loaded bundle has everything needed for another game, even offline.
    await target.ctx.setOffline(true);
    await target.p.locator('#free').click();
    await target.p.evaluate("press('A')");
    assert.equal(await target.p.evaluate('input'),'A    ');
    await target.ctx.setOffline(false);
    await target.p.reload();await target.p.locator('#free').click();
    assert.equal(await target.p.evaluate('input'),'A    ');
    assert.deepEqual(errors,[]);
    for(const ctx of contexts)await ctx.close();
    console.log('PASS mobile bundle: cross-time-zone daily, backup migration, native share mock, offline play and reload');
  }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
