// Browser smoke tests against the built Angular SPA. All API responses are local fixtures.
// This script never contacts the deployed PayRail API or uses real credentials.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve('dist/merchant/browser');
const output = resolve('smoke-screenshots');
await mkdir(output, {recursive:true});
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.ico':'image/x-icon','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server = createServer(async (req,res)=>{
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    if (path.startsWith('/api/')) {res.writeHead(500).end('Unmocked API request'); return;}
    let file = resolve(root,'.'+decodeURIComponent(path));
    if (file !== root && !file.startsWith(root+sep)) {res.writeHead(403).end();return;}
    if (!(await stat(file).catch(()=>null))?.isFile()) {
      if(extname(file)){res.writeHead(404).end();return;}
      file=resolve(root,'index.html');
    }
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
  }catch{res.writeHead(500).end();}
});
await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
const origin='http://127.0.0.1:'+server.address().port;
const permissions=['payments.read','team.read','merchant.manage','audit.read','api_keys.read','webhooks.read','roles.read'];
const payments=[
  {paymentRef:'fixture-payment-one',reference:'Sample order 001',amountMinor:12500,currency:'ZAR',status:'SUCCESS',createdAt:'2026-01-02T09:00:00Z'},
  {paymentRef:'fixture-payment-two',reference:'Sample order 002',amountMinor:8500,currency:'ZAR',status:'PENDING',createdAt:'2026-01-02T08:30:00Z'},
  {paymentRef:'fixture-payment-three',reference:'Sample order 003',amountMinor:4200,currency:'ZAR',status:'FAILED',createdAt:'2026-01-02T08:00:00Z'},
];
const empty={items:[],total:0};
const browser = await chromium.launch({headless:true});
try {
  for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
    const context=await browser.newContext({viewport,colorScheme:'light'});
    const page=await context.newPage();
    const errors=[],unexpected=[];
    page.on('pageerror',e=>errors.push(String(e)));
    let limited=false;
    let healthStatus=200;
    let registered=false, verified=false;
    const verificationToken='v'.repeat(43);
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin){
        if(['fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname))return route.continue();
        return route.abort();
      }
      if(url.pathname==='/health'){
        assert.equal(route.request().method(),'GET');
        assert.equal(route.request().headers().authorization,undefined);
        assert.equal(route.request().headers()['x-api-key'],undefined);
        return route.fulfill({status:healthStatus,json:{status:healthStatus===200?'UP':'DOWN'}});
      }
      if(!url.pathname.startsWith('/api/')) return route.continue();
      let result;
      if(url.pathname==='/api/v1/auth/register' && route.request().method()==='POST'){
        registered=true;
        return route.fulfill({status:201,json:{merchantId:'fixture-workspace',email:'fixture@example.test',createdAt:'2026-01-02T09:00:00Z'}});
      }else if(url.pathname==='/api/v1/auth/verify-email' && route.request().method()==='POST'){
        assert(registered);
        assert.equal(route.request().postDataJSON().token,verificationToken);
        verified=true;
        return route.fulfill({status:204});
      }else if(url.pathname==='/api/v1/auth/login' && route.request().method()==='POST'){
        if(!verified) return route.fulfill({status:401,json:{error:{code:'INVALID_CREDENTIALS'}}});
        result={token:'fixture-token-not-a-real-credential',expiresAt:'2099-01-01T00:00:00Z'};
      }else if(route.request().method()!=='GET'){
        unexpected.push(route.request().method()+' '+url.pathname);
        return route.fulfill({status:404,json:{error:{code:'UNEXPECTED_FIXTURE_REQUEST'}}});
      }else if(url.pathname==='/api/v1/users/me'){
        result={userId:'fixture-user',email:'fixture@example.test',workspace:{merchantRef:'fixture-workspace',businessName:'Sample sandbox workspace'},roles:['VIEWER'],permissions:limited?[]:permissions};
      }else if(url.pathname==='/api/v1/notifications/unread-count'){
        result={count:0};
      }else if(url.pathname==='/api/v1/users/me/sessions/current'){
        result={sessionId:null};
      }else if(url.pathname==='/api/v1/payments'){
        const status=url.searchParams.get('status');
        const items=status?payments.filter(p=>p.status===status):payments;
        result={items,total:items.length};
      }else if(['/api/v1/merchant/api-keys','/api/v1/merchant/webhooks/deliveries','/api/v1/merchant/roles','/api/v1/merchant/roles/permissions'].includes(url.pathname)){
        result=[];
      }else if(['/api/v1/merchant/users/page','/api/v1/merchant/devices/page','/api/v1/merchant/audit-logs/page','/api/v1/notifications/page','/api/v1/users/me/devices/page','/api/v1/users/me/sessions/page'].includes(url.pathname)){
        result=empty;
      }else{
        unexpected.push(url.pathname);
        return route.fulfill({status:404,json:{error:{code:'UNEXPECTED_FIXTURE_REQUEST'}}});
      }
      return route.fulfill({status:200,json:result});
    });
    async function signIn(){
      await page.goto(origin+'/login');
      await page.locator('input[type=email]').fill('fixture@example.test');
      await page.locator('input[type=password]').fill('fixture-password-only');
      await page.getByRole('button',{name:'Sign in',exact:true}).click();
      await page.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    }
    async function checkLayout(){
      const overflow=await page.locator('main').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert(overflow<=3,'Horizontal overflow on '+page.url()+' ('+label+'): '+overflow+'px');
    }
    async function nav(path,heading){
      if(label==='mobile') await page.getByRole('button',{name:'Toggle navigation'}).click();
      await page.locator('mat-sidenav a[href="'+path+'"]').click();
      await page.getByRole('heading',{name:heading,exact:true}).waitFor();
      await checkLayout();
    }
    // Public marketing and learning pages require no identity or API calls.
    await page.goto(origin+'/');
    await page.getByRole('heading',{name:/Payment technology/}).waitFor();
    await checkLayout();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:resolve(output,label+'-public-home.png'),fullPage:true});
    if(label==='mobile'){
      await page.getByRole('button',{name:'Open navigation'}).click();
      await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'About',exact:true}).click();
    }else{
      await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'About',exact:true}).click();
    }
    await page.getByRole('heading',{name:/Making payment technology/}).waitFor();
    await checkLayout();
    for (const [path,heading] of [
      ['/services',/One sandbox/], ['/for-me',/Understand what happens/],
      ['/for-my-business',/Explore a merchant workspace/], ['/developers',/Understand the pieces/],
      ['/security',/Understand access/], ['/privacy',/Keep your demonstration data/],
      ['/sandbox-usage',/A safe space/]
    ]) {
      await page.goto(origin+path);
      await page.getByRole('heading',{name:heading}).waitFor();
      await checkLayout();
    }
    await page.goto(origin+'/api-docs');
    await page.getByRole('heading',{name:'Overview',exact:true}).waitFor();
    await checkLayout();
    const docsNav=page.getByRole('navigation',{name:'API documentation navigation'});
    await docsNav.getByRole('link',{name:'Understanding the API',exact:true}).click();
    await page.getByRole('heading',{name:'Understanding the API',exact:true}).waitFor();
    await checkLayout();
    await docsNav.getByRole('link',{name:'Make your first request',exact:true}).click();
    await page.getByRole('heading',{name:'Make your first request',exact:true}).waitFor();
    for(const [language,filename] of [['Java','PayRailHealth.java'],['C#','Program.cs'],['Python','payrail_health.py'],['JavaScript','payrail-health.mjs']]){
      await page.getByRole('button',{name:language,exact:true}).click();
      await page.getByText(filename,{exact:true}).waitFor();
      assert.match(await page.locator('pre[aria-label="Code example"]').innerText(),/payrail-api-lmyf\.onrender\.com\/health/);
      await checkLayout();
    }
    await page.getByRole('button',{name:'Check API status'}).click();
    await page.getByText('HTTP 200 · Available',{exact:true}).waitFor();
    healthStatus=503;
    await page.getByRole('button',{name:'Check API status'}).click();
    await page.getByText('HTTP 503 · Unavailable',{exact:true}).waitFor();
    await page.screenshot({path:resolve(output,label+'-api-docs-first-request.png'),fullPage:true});
    await docsNav.getByRole('link',{name:'FAQ & troubleshooting',exact:true}).click();
    await page.getByRole('heading',{name:'FAQ & troubleshooting',exact:true}).waitFor();
    await page.getByText('Do I need an account or API key for my first request?',{exact:true}).click();
    await page.getByText('No. GET /health is public',{exact:false}).waitFor();
    await checkLayout();
    await docsNav.getByRole('link',{name:'Swagger & OpenAPI',exact:true}).click();
    await page.getByRole('heading',{name:'Swagger & OpenAPI',exact:true}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Open Swagger UI'}).getAttribute('href'),'https://payrail-api-lmyf.onrender.com/swagger-ui/index.html');
    assert.equal(await page.getByRole('link',{name:'View OpenAPI JSON'}).getAttribute('href'),'https://payrail-api-lmyf.onrender.com/v3/api-docs');
    await checkLayout();
    await page.screenshot({path:resolve(output,label+'-api-docs-swagger.png'),fullPage:true});
    console.log(label+' API docs navigation, languages, credential-free status and Swagger links passed');
    await page.goto(origin+'/help-centre');
    await page.getByRole('heading',{name:'How can we help?'}).waitFor();
    const search=page.getByRole('searchbox',{name:'Search help articles'});
    await search.fill('real money');
    await page.getByText('Does PayRail move real money?',{exact:true}).waitFor();
    await search.fill('no-article-fixture-xyz');
    await page.getByRole('heading',{name:'No articles found'}).waitFor();
    await page.getByRole('button',{name:'Clear filters'}).click();
    await page.getByRole('button',{name:'Transactions',exact:true}).click();
    await page.getByText('What does Pending mean?',{exact:true}).click();
    await page.getByText('Pending means the sample record',{exact:false}).waitFor();
    await checkLayout();
    await page.screenshot({path:resolve(output,label+'-public-help.png'),fullPage:true});
    await page.goto(origin+'/newsroom');
    await page.getByRole('heading',{name:'News and product updates.'}).waitFor();
    await page.getByRole('button',{name:'Engineering',exact:true}).click();
    await page.getByRole('link',{name:/Read update: Building confidence/}).click();
    await page.getByRole('heading',{name:'Building confidence through automated tests'}).waitFor();
    await checkLayout();
    await page.goto(origin+'/how-to-use');
    await page.getByRole('heading',{name:'Learn PayRail, one step at a time.'}).waitFor();
    await page.getByRole('button',{name:'Successful',exact:true}).click();
    await page.getByRole('button',{name:'View sample result'}).click();
    await page.getByRole('heading',{name:'Sample record completed'}).waitFor();
    await checkLayout();
    await page.screenshot({path:resolve(output,label+'-public-walkthrough.png'),fullPage:true});
    await page.getByRole('button',{name:'Reset walkthrough'}).click();
    await page.getByRole('heading',{name:'Sample record completed'}).waitFor({state:'detached'});
    await page.goto(origin+'/missing-public-route');
    await page.getByRole('heading',{name:"We couldn't find that page."}).waitFor();
    await checkLayout();
    assert.deepEqual(unexpected,[],'Unexpected public API calls');
    console.log(label+' public navigation, help search, articles and walkthrough passed');
    await page.goto(origin+'/register');
    await page.getByLabel('Business name').fill('Sample sandbox workspace');
    await page.getByLabel('Contact name').fill('Fixture user');
    await page.locator('input[type=email]').fill('fixture@example.test');
    await page.locator('input[type=password]').fill('fixture-password-only');
    await page.getByRole('button',{name:'Create workspace',exact:true}).click();
    await page.getByRole('heading',{name:'Registration received'}).waitFor();
    await page.goto(origin+'/verify-email#token='+verificationToken);
    await page.getByRole('button',{name:'Verify email',exact:true}).click();
    await page.getByRole('heading',{name:'Email verified',exact:true}).waitFor();
    assert.equal(new URL(page.url()).hash,'','Verification token must be removed from the browser URL');
    await signIn();
    await page.getByRole('heading',{name:'Payment summary'}).waitFor();
    await checkLayout();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:resolve(output,label+'-overview-light.png')});
    await page.getByRole('button',{name:/Theme preference/}).click();
    await page.getByRole('menuitem',{name:/Dark theme/}).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.screenshot({path:resolve(output,label+'-overview-dark.png')});
    for (const [path,heading] of [['/payments','Payments'],['/users','Users'],['/devices','Devices'],['/audit-logs','Audit logs'],['/api-keys','API keys'],['/webhooks','Webhooks'],['/notifications','Notifications'],['/account','My account']]) {
      await nav(path,heading);
    }
    await page.getByRole('link',{name:'Manage security'}).click();
    await page.getByRole('heading',{name:'Security settings',exact:true}).waitFor();
    await checkLayout();
    await page.screenshot({path:resolve(output,label+'-security-dark.png')});
    await page.getByRole('link',{name:'View devices',exact:true}).click();
    await page.getByRole('heading',{name:'Your devices',exact:true}).waitFor();
    await checkLayout();
    await page.getByRole('link',{name:'Back to security settings'}).click();
    await page.getByRole('link',{name:'View sessions',exact:true}).click();
    await page.getByRole('heading',{name:'Your sessions',exact:true}).waitFor();
    await checkLayout();
    await page.getByRole('link',{name:'Back to security settings'}).click();
    await page.getByRole('link',{name:'Change password',exact:true}).click();
    await page.getByRole('heading',{name:'Change password',exact:true}).waitFor();
    await checkLayout();
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await page.getByRole('heading',{name:'Welcome back'}).waitFor();
    limited=true;
    await signIn();
    await page.getByText('Your role does not include permission to view payment statistics.').waitFor();
    assert.equal(await page.locator('mat-sidenav a[href="/payments"]').count(),0);
    assert.equal(await page.locator('mat-sidenav a[href="/users"]').count(),0);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark','Theme preference should survive reload');
    assert.deepEqual(unexpected,[],'Unexpected API calls');
    assert.deepEqual(errors,[],'Browser JavaScript errors');
    await context.close();
    console.log(label+' dashboard navigation, sandbox API fixtures, theme, permissions, layouts and sign out passed');
  }
}finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
