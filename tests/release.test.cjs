const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist'),read=file=>fs.readFileSync(path.join(root,file),'utf8');

test('release assets have no external requests, inline scripts, inline styles or missing files',()=>{
  const html=read('dist/index.html'),css=read('dist/style.css'),scripts=[...html.matchAll(/<script src="([^"?]+)\?v=\w+" defer><\/script>/g)].map(match=>match[1]);
  assert.match(html,/<title>botle<\/title>/);assert.match(html,/<html lang="en">/);
  assert.deepEqual(scripts,['engine.js','bottles.js','daily.js','crews.js','robots.js','session.js','sound.js','app.js']);
  assert.deepEqual(fs.readdirSync(dist).filter(file=>file.endsWith('.js')).sort(),scripts.slice().sort());
  assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));assert(!/\son\w+\s*=/i.test(html));assert(!/\sstyle\s*=/i.test(html));
  assert(!/@import\s|https?:\/\//.test(css));
  for(const [,asset] of css.matchAll(/url\(([^)]+)\)/g))assert(fs.existsSync(path.join(dist,asset)),`Missing ${asset}`);
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"?]+)[^"]*"/g)){assert(!/^(?:https?:|\/\/|javascript:)/.test(asset),asset);assert(fs.existsSync(path.join(dist,asset)),`Missing ${asset}`)}
  for(const file of scripts){
    const code=read(`dist/${file}`).replaceAll('http://www.w3.org/2000/svg','');
    assert(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(code),`${file} must not use the network`);
    assert(!/cssText|setAttribute\('style'|<[^>]*\sstyle=|\beval\s*\(|new Function\s*\(/.test(code),`${file} must respect the content policy`);
  }
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]));
  for(const [,id] of read('dist/app.js').matchAll(/\$\('([^']+)'\)/g))assert(ids.has(id),`Missing UI element ${id}`);
});
test('standalone hosting headers and HTML fallback agree on the content policy',()=>{
  const html=read('dist/index.html'),headers=read('dist/_headers');
  const meta=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1],header=headers.match(/Content-Security-Policy: (.+)/)[1];
  assert.equal(header,`${meta}; frame-ancestors 'none'`);
  for(const policy of ["script-src 'self'","style-src 'self'","style-src-attr 'none'","connect-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'"])assert(meta.includes(policy));
  assert(!meta.includes('unsafe-inline'));assert(!meta.includes('unsafe-eval'));
  for(const name of ['X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','X-Frame-Options: DENY','Strict-Transport-Security: max-age=31536000'])assert(headers.includes(name));
});
test('Vercel sends the same headers as _headers, which it does not read, and serves only dist',()=>{
  const config=JSON.parse(read('vercel.json')),listed=read('dist/_headers').split('\n').filter(line=>/^\s+\S/.test(line)).map(line=>line.trim());
  assert.equal(config.outputDirectory,'dist');assert.equal(config.headers.length,1);assert.equal(config.headers[0].source,'/(.*)');
  assert.deepEqual(config.headers[0].headers.map(({key,value})=>`${key}: ${value}`),listed);
});
// Contrast of every text and background pair the page uses, including all seven seas.
test('text contrast is at least 4.5 to 1',()=>{
  const css=read('dist/style.css'),light=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
  const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return(x+.05)/(y+.05)};
  const seas=[...css.matchAll(/data-sea="\d"\]\{--sea:(#\w{6});--deep:(#\w{6})\}/g)];assert.equal(seas.length,7);
  const pairs=[['#1e2a3f','#fff6de'],['#1e2a3f','#f1dfb4'],['#1e2a3f','#ffc53d'],['#4d5a6b','#fff6de'],['#4d5a6b','#f1dfb4'],['#ffffff','#7d5530'],['#3d4854','#b9c1c0']];
  for(const [,sea,deep] of seas)pairs.push(['#ffffff',sea],['#ffffff',deep],['#ffc53d',deep]);
  for(const [text,back] of pairs)assert(ratio(text,back)>=4.5,`${text} on ${back}: ${ratio(text,back).toFixed(2)}`);
});
test('script and style links carry the current version, so old and new files never mix',()=>{
  assert(read('dist/index.html')===require('../tools/stamp.cjs').stamped(),'dist changed: run node tools/stamp.cjs');
});
