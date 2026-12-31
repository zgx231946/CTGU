// Render menu thumbnails once when a model changes, outside the game's startup.
const {buildSync}=require('esbuild');
const {chromium}=require('playwright');
const {writeFileSync}=require('node:fs');
const {join,delimiter}=require('node:path');

const bundle=buildSync({
  nodePaths:process.env.NODE_PATH?.split(delimiter),
  stdin:{resolveDir:__dirname,contents:`
    import {WebGLRenderer} from 'three';
    import {names,character,portraits} from './characters.js';
    import {fleet,vehicle} from './rides.js';
    import {weaponPortraits} from './weapons.js';
    const renderer=new WebGLRenderer({antialias:true});
    window.previews={
      avatar:portraits(renderer,names.map((_,i)=>character(i))),
      ride:portraits(renderer,fleet.map(vehicle),true),
      weapon:weaponPortraits(renderer)
    };
  `},
  bundle:true,write:false
});

async function render(){
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const images=await page.evaluate(()=>window.previews);
    for(const [kind,urls] of Object.entries(images)){
      urls.forEach((url,i)=>{
        const index=kind==='avatar'?i:i+1;
        const file=join(__dirname,'../views',kind+index+'.webp');
        writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));
      });
    }
  }finally{
    await browser.close();
  }
}
render().catch(error=>{console.error(error);process.exitCode=1});
