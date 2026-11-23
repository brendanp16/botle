const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

test('release assets have no external network dependencies, inline scripts, or missing files',()=>{
  const html=read('dist/index.html'),css=read('dist/style.css'),app=read('dist/app.js');
  assert.match(html,/<title>botle<\/title>/);
  assert(!/@import\s|https?:\/\//.test(css));
  assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));
  assert(!/\son\w+\s*=/i.test(html));
  assert(!/style\.cssText|\beval\s*\(|new Function\s*\(/.test(app));
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    assert(!/^(?:https?:|\/\/|javascript:)/.test(asset),asset);
    assert(fs.existsSync(path.join(root,'dist',asset)),`Missing ${asset}`);
  }
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]));
  for(const [,id] of app.matchAll(/\$\('([^']+)'\)/g))assert(ids.has(id),`Missing UI element ${id}`);
  const scripts=[...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(match=>match[1]);
  assert.deepEqual(scripts,['puzzle.js','progress.js','app.js']);
});
test('standalone hosting headers and HTML fallback agree on the content policy',()=>{
  const html=read('dist/index.html'),headers=read('dist/_headers');
  const meta=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const header=headers.match(/Content-Security-Policy: (.+)/)[1];
  assert.equal(header,`${meta}; frame-ancestors 'none'`);
  for(const policy of ["script-src 'self'","style-src 'self'","connect-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'"])assert(meta.includes(policy));
  assert(!meta.includes('unsafe-inline'));assert(!meta.includes('unsafe-eval'));
  for(const headerName of ['X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','X-Frame-Options: DENY','Strict-Transport-Security: max-age=31536000'])assert(headers.includes(headerName));
});
