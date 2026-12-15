import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
const config=JSON.parse(await readFile('profile/config.json','utf8'));
const projectRows=[];
for(let i=0;i<config.projects.length;i+=2)projectRows.push(config.projects.slice(i,i+2).map((_,j)=>'project-'+(i+j+1)));
const rows=[['header'],['about'],['stack'],['stats','languages'],['streak'],['projects'],...projectRows,['link-1','link-2','link-3','link-4'],['footer']];
for(const theme of ['light','dark']) {
 let top=20; const layers=[];
 for(const row of rows){
  let left=20,maxHeight=0;
  for(const id of row){
   const width=row.length===1?896:row.length===2?440:212;
   const input=await sharp(await readFile('profile/cards/'+id+'-'+theme+'.svg')).resize({width}).png().toBuffer({resolveWithObject:true});
   layers.push({input:input.data,left,top});left+=width+16;maxHeight=Math.max(maxHeight,input.info.height);
  }top+=maxHeight+16;
 }
 await sharp({create:{width:936,height:top+4,channels:4,background:theme==='dark'?'#0d1117':'#ffffff'}}).composite(layers).png().toFile('profile/preview-'+theme+'.png');
}
