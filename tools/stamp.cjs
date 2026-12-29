// Run after changing anything in dist/: node tools/stamp.cjs
// Puts a hash of the scripts and styles on their links in index.html, so a browser can
// never mix files from two versions, whatever cache headers the host sends.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const dist=path.join(__dirname,'../dist'),page=path.join(dist,'index.html');
const LINK=/((?:src|href)="[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g;
function stamped(){
  const hash=createHash('sha256');
  for(const file of fs.readdirSync(dist).filter(name=>/\.(js|css)$/.test(name)).sort())hash.update(file).update(fs.readFileSync(path.join(dist,file)));
  const version=hash.digest('hex').slice(0,8);
  return fs.readFileSync(page,'utf8').replace(LINK,`$1?v=${version}"`);
}
if(require.main===module)fs.writeFileSync(page,stamped());
module.exports={stamped};
