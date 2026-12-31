// Vendor the *same tested* guest planner and geometry engine from Cabinet Maker Pro.
// Run only from a reviewed CMP checkout: node scripts/sync-homeowner-planner.mjs /path/to/cabinetmakerpro-site
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cmp=process.argv[2];if(!cmp)throw Error('Supply the reviewed Cabinet Maker Pro checkout path.');
const dir=path.join(root,'planner'),src=path.join(cmp,'public/planner'),cab=path.join(cmp,'public/app/cab');
for(const name of ['planner.js','model.js','photo.js','planner.css','version.json'])fs.copyFileSync(path.join(src,name),path.join(dir,name));
for(const rel of ['engine.js','measure-grid.js','draw.js','looks.js','scene3d.js','wood.js','resize.js','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/THREE-LICENSE.txt']){
  const out=path.join(dir,'cab',rel);fs.mkdirSync(path.dirname(out),{recursive:true});fs.copyFileSync(path.join(cab,rel),out);
}
let html=fs.readFileSync(path.join(src,'index.html'),'utf8').replaceAll('Cabinet Maker Pro','National Closet Company').replace('<body>','<body data-brand="National Closet Company" data-review="/#consult">').replace('<img src="/app/wordmark.png" alt="National Closet Company"><span>Design Studio</span>','<img class="ncc-logo" src="/img/ncc-logo-nc.webp" alt="National Closet Company"><span>National Closet Co. <small>Design Studio</small></span>').replace('href="/favicon.svg"','href="/favicon.ico"').replace('<script type="module" src="./planner.js"></script>','<script type="module" src="./planner.js"></script>\n<script type="module" src="./notify.js"></script>');
// "Send to a designer" (planner/send.js, send.css): the studio's goal is a design sent
// to us with a name, phone and email, so its tag, its stylesheet and the privacy line go in here.
for(const [from,to] of [
  ['<script type="module" src="./notify.js"></script>','<script type="module" src="./notify.js"></script>\n<script type="module" src="./send.js"></script>'],
  ['<link rel="stylesheet" href="./planner.css">','<link rel="stylesheet" href="./planner.css">\n<link rel="stylesheet" href="./send.css">'],
  ['Your design stays on this device. Optional photo','Your design stays on this device until you send it to a designer. Optional photo'],
  ['Create a measured layout, add storage, and see how it looks in 3D. No account required.','Create a measured layout, add storage and see it in 3D. Then send it to one of our designers. Free, with no account.'],
]){if(!html.includes(from))throw Error('The studio page changed; "Send to a designer" could not be added at: '+from);html=html.replace(from,to);}
// send.js finds the review step by these pieces of planner.js; a new upstream version must still have them.
{const js=fs.readFileSync(path.join(dir,'planner.js'),'utf8');for(const need of ["'print'","'download'","dataset.review","homeowner-planner-v1","Submitting the existing inquiry form","The design file keeps the full editable layout"])if(!js.includes(need))throw Error('planner/send.js looks for "'+need+'", which planner.js no longer has.');}
if(!html.includes('data-review="/#consult"'))throw Error('Brand adaptation failed.');
if(!html.includes('src="./notify.js"'))throw Error('The office alert (planner/notify.js) lost its script tag.');
fs.writeFileSync(path.join(dir,'index.html'),html);
fs.appendFileSync(path.join(dir,'planner.css'),'\n/* National Closet Company brand treatment */\n.brand .ncc-logo{width:62px;max-height:42px}.brand>span{font-size:1rem}.brand>span small{display:block;font-size:.68rem;font-weight:500;color:var(--muted)}@media(max-width:850px){.brand>span{display:block;font-size:.75rem;padding-left:8px}.brand .ncc-logo{width:45px}}\n');
const rev=execFileSync('git',['-C',cmp,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
console.log('Copied guest planner based on CMP '+rev);
