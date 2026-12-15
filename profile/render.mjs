import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
import {streaks,allocate} from './metrics.mjs';
const c=JSON.parse((await readFile('profile/config.json','utf8')).replace(/^\uFEFF/,''));
let data=null;
try {data=JSON.parse(await readFile('profile/data/github.json','utf8'));} catch(e) {if(e.code!=='ENOENT') throw e;}
if(data && data.username!==c.username) throw new Error('Cached data belongs to a different user');
const font=await readFile('profile/fonts/JetBrainsMono-Regular.ttf');
await mkdir('profile/cards',{recursive:true});
const palettes={
 dark:{bg:'#140A0B',border:'#2E1A1C',text:'#FBF3EC',muted:'#A98F8B',grid:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],accent:'#FF5A5E'},
 light:{bg:'#FBF3EC',border:'#EAD3CC',text:'#1E0B0C',muted:'#7A5E5A',grid:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],accent:'#B8151B'}
};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const round=(n)=>Math.round(n*100)/100;
let p;
const rect=(x,y,w,h,fill,r=3,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+extra+'/>';
const txt=(x,y,text,size=18,color=p.text,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" '+extra+'>'+esc(text)+'</text>';
const block=(x,y,s,color,i=0,extra='')=>rect(x,y,s,s,color,2,'class="build" style="--i:'+i+'" '+extra);
const section=(n,title,subtitle)=>txt(36,38,n+' / '+title.toUpperCase(),15,p.accent,'letter-spacing="2"')+(subtitle?txt(36,70,subtitle,14,p.muted):'');
const unavailable=()=>data?txt(36,423,'PUBLIC DATA · '+data.fetchedAt.slice(0,10)+' UTC',11,p.muted):txt(36,423,'Sample data · awaiting first GitHub sync',12,p.muted);
function logo(slug,x,y,size=30,color=p.text) {
 const key=Object.keys(icons).find(k=>icons[k]?.slug===slug);
 if(key) return '<g fill="'+color+'" transform="translate('+x+' '+y+') scale('+size/24+')"><path d="'+icons[key].path+'"/></g>';
 if(slug==='linkedin') return '<g fill="'+color+'" transform="translate('+x+' '+y+') scale('+size/24+')"><rect x="1" y="1" width="22" height="22" rx="3" fill="none" stroke="'+color+'"/><circle cx="6.5" cy="6.5" r="1.5"/><path d="M5 10h3v9H5zm6 0h3v1c2-2 6-1 6 3v5h-3v-5c0-2-3-2-3 0v5h-3z"/></g>';
 if(slug==='mail') return '<g stroke="'+color+'" stroke-width="1.8" fill="none" transform="translate('+x+' '+y+') scale('+size/24+')"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 5 10 8 10-8"/></g>';
 return '<g stroke="'+color+'" stroke-width="2" fill="none" transform="translate('+x+' '+y+') scale('+size/24+')"><path d="m8 5-6 7 6 7m8-14 6 7-6 7m-5-17-2 20"/></g>';
}
const slugMap={'C':'c','C++':'cplusplus','Java':'openjdk','JavaScript':'javascript','TypeScript':'typescript','Spring Boot':'springboot','React':'react','Tailwind CSS':'tailwindcss','PostgreSQL':'postgresql','Redis':'redis','Docker':'docker','Linux':'linux','NGINX':'nginx','Git':'git','Maven':'apachemaven','Figma':'figma'};
function wrap(str,max) { const words=str.split(/\s+/),lines=[];let line='';for(const word of words){if((line+' '+word).trim().length>max&&line){lines.push(line);line=word;}else line=(line+' '+word).trim();}if(line)lines.push(line);return lines;}
const bitmap={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],
 C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],
 E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],
 G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],
 K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],
 M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],
 O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],
 Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],
 W:['10001','10001','10001','10101','10101','10101','01010'],X:['10001','10001','01010','00100','01010','10001','10001'],
 Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],' ':Array(7).fill('00000')
};
let photo=sharp(c.avatar).rotate(); if(c.avatarCrop)photo=photo.extract(c.avatarCrop);
const portrait=await photo.normalise().resize(40,40,{fit:'cover',position:'attention'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
const cards=[];
async function card(id,w,h,body,title) {
 const chars=[...new Set((title+body.replace(/<[^>]*>/g,'').replace(/&[a-z]+;/g,' ')+' &<>').split(''))].join('');
 const embedded=(await subsetFont(font,chars,{targetFormat:'woff2'})).toString('base64');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-labelledby="title desc"><title id="title">'+esc(title)+'</title><desc id="desc">'+esc('Animated contribution-square card. '+title)+'</desc><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,'+embedded+') format("woff2")}text{font-family:JB,\'Courier New\',monospace;font-weight:400}.build{transform-box:fill-box;transform-origin:center;animation:build 12s infinite backwards;animation-delay:calc(var(--i,0)*18ms)}.flip{animation-name:flip}.sweep{animation:sweep 12s infinite}.branch{stroke-dasharray:260;animation:branch 12s infinite}@keyframes build{0%,2%{opacity:0;transform:scale(.3) translateY(-7px)}15%,90%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.9)}}@keyframes flip{0%,2%{opacity:0;transform:scaleX(0)}15%,90%{opacity:1;transform:scaleX(1)}100%{opacity:0}}@keyframes sweep{0%,20%,95%,100%{opacity:0}35%,70%{opacity:.5}}@keyframes branch{0%{stroke-dashoffset:260}22%,90%{stroke-dashoffset:0}100%{stroke-dashoffset:260}}@media(prefers-reduced-motion:reduce){.build,.sweep,.branch{animation:none!important;opacity:1;transform:none}.branch{stroke-dashoffset:0}}</style>'+rect(1,1,w-2,h-2,p.bg,18,'stroke="'+p.border+'"')+body+'</svg>\n';
 await writeFile('profile/cards/'+id+'-'+theme+'.svg',svg);
 if(theme==='light') cards.push({id,w,h,title});
}
let theme;
for(theme of ['light','dark']){
 p=palettes[theme];
 let b=txt(454,57,'// '+c.username,15,p.muted);
 const cell=7.25;
 const shades=theme==='dark'?['#24100F','#400C10','#6B1016','#9A1218','#C3222A','#E6444C','#FF9190']:['#F7DED8','#F1BEB7','#EA9991','#DB6A64','#BD3A3D','#971B23','#63141B'];
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){
 const k=(y*40+x)*portrait.info.channels, rgb=portrait.data;
 const lum=(rgb[k]*.2126+rgb[k+1]*.7152+rgb[k+2]*.0722)/255;
 const shade=Math.min(6,Math.floor((theme==='dark'?lum:1-lum)*7));
 b+=block(62+x*cell,62+y*cell,5.8,shades[shade],Math.floor(x*1.3+y*.5));
 }
 b+=txt(62,387,'01 / '+c.fullName.toUpperCase(),13,p.muted);
 const name=c.name.toUpperCase().slice(0,8),step=Math.min(21,735/(name.length*6));
 for(let y=0;y<7;y++)for(let x=0;x<name.length*6-1;x++){
 const bit=(bitmap[name[Math.floor(x/6)]]||bitmap[' '])[y][x%6]==='1';
 b+=block(round(454+x*step),round(110+y*step),round(step-4),bit?p.accent:p.grid[(x*7+y*3)%13===0?1:0],x*1.3+y*.4);
 }
 b+=txt(454,307,c.role,27)+txt(454,343,c.location,16,p.muted)+txt(454,383,c.tagline,16,p.accent);
 await card('header',1280,420,b,c.fullName+' | '+c.role+' | '+c.location);
 b=section('02','About','git log --graph / profile notes');
 b+='<path d="M53 110V277" class="branch" stroke="'+p.accent+'" stroke-width="3"/>';
 c.about.forEach((item,i)=>{
 const y=118+i*53,hash=createHash('sha256').update(item.message).digest('hex').slice(0,7);
 b+='<g class="build" style="--i:'+i*12+'">'+rect(47,y-10,12,12,p.accent,2)+txt(83,y,hash,16,p.accent)+txt(181,y,item.message,17)+txt(181,y+20,(i===0?'(HEAD -> main) · ':'')+item.label,12,p.muted)+'</g>';
 });
 await card('about',1280,340,b,'About Hamza: '+c.about.map(a=>a.message).join('; '));
 b=section('03','Stack','16 tools / from pointers to pixels');
 c.stack.slice(0,16).forEach((tool,i)=>{
 const x=36+(i%8)*153,y=98+Math.floor(i/8)*130;
 b+='<g class="build flip" style="--i:'+i*4+'">'+rect(x,y,137,112,p.grid[0],10)+logo(slugMap[tool],x+49,y+18,38)+txt(x+68.5,y+86,tool,tool.length>10?12:14,p.text,'text-anchor="middle"')+'</g>';
 });
 await card('stack',1280,390,b,'Technology stack: '+c.stack.join(', '));
 b=section('04','Public activity','Commits, PRs & issues / past year');
 const statItems=[['commits','Commits'],['prs','PRs'],['issues','Issues'],['stars','Stars'],['repos','Repos']];
 const max=data?Math.max(1,...statItems.map(([k])=>data.stats[k])):1;
 statItems.forEach(([key,label],i)=>{
 const x=44+i*110,value=data?.stats[key],n=data?Math.ceil(Math.log1p(value)/Math.log1p(max)*10):0;
 for(let j=0;j<10;j++) b+=block(x,333-j*20,15,p.grid[0],0)+block(x+20,333-j*20,15,p.grid[0],0)+block(x+40,333-j*20,15,p.grid[0],0);
 for(let j=0;j<n;j++) for(let col=0;col<3;col++) b+=block(x+col*20,333-j*20,15,p.grid[Math.min(4,2+Math.floor(j/4))],i*5+j*3);
 b+=txt(x+27,Math.max(117,322-n*20),value??'—',23,p.text,'text-anchor="middle"')+txt(x+27,377,label,13,p.muted,'text-anchor="middle"');
 });
 b+=txt(36,400,'Stars & repos / owned public, non-fork',11,p.muted)+unavailable();
 await card('stats',630,450,b,'Public GitHub activity. '+(data?JSON.stringify(data.stats):'Sample data: real statistics not yet fetched.'));
 b=section('05','Languages','100 squares / 1 square = 1% of code bytes');
 let langs=[];
 if(data?.languages.length){
 const top=data.languages.slice(0,5),rest=data.languages.slice(5).reduce((s,l)=>s+l.size,0);
 langs=allocate(rest?[...top,{name:'Other',size:rest,color:p.muted}]:top);
 }
 const cells=langs.flatMap(l=>Array(l.count).fill(l));
 for(let i=0;i<100;i++) b+=block(36+i%10*22,109+Math.floor(i/10)*22,17,cells[i]?.color||p.grid[0],i*.7);
 langs.forEach((l,i)=>{b+=rect(285,115+i*42,11,11,l.color,2)+txt(307,125+i*42,l.name.length>16?l.name.slice(0,15)+'…':l.name,14)+txt(586,125+i*42,l.count+'%',14,p.muted,'text-anchor="end"');});
 if(!langs.length)b+=txt(289,173,'Awaiting data',16,p.muted);
 b+=txt(36,388,'Owned public repositories · forks excluded',11,p.muted)+unavailable();
 await card('languages',630,450,b,'Language percentages by code bytes. '+(data?langs.map(l=>l.name+' '+l.count+'%').join(', '):'Sample data: language distribution not yet fetched.'));
 const days=data?.calendar.weeks.flatMap(w=>w.contributionDays)||[];
 const streak=streaks(days,data?.to?.slice(0,10));
 b=section('06','Consistency','A year of public contributions / UTC');
 const maxDay=Math.max(1,...days.map(d=>d.contributionCount));
 const start=days.length?new Date(days[0].date+'T00:00:00Z').getUTCDay():0;
 for(let i=0;i<Math.max(371,Math.ceil((days.length+start)/7)*7);i++){
 const day=days[i-start],level=day?.contributionCount?Math.max(1,Math.ceil(day.contributionCount/maxDay*4)):0;
 const x=36+Math.floor(i/7)*16,y=119+i%7*20;
 if(day || !data)b+=block(x,y,12,p.grid[level],Math.floor(i/7)*1.2);
 if(day&&streak.longestStart&&day.date>=streak.longestStart&&day.date<=streak.longestEnd)b+=rect(x-1,y-1,14,14,'none',3,'stroke="'+p.accent+'" stroke-width="1" class="sweep" style="animation-delay:'+round(i*.006)+'s"');
 }
 const metrics=[['Contributions',data?.calendar.totalContributions],['Current streak',data?streak.current+(streak.current===1?' day':' days'):null],['Longest streak',data?streak.longest+(streak.longest===1?' day':' days'):null]];
 metrics.forEach(([label,value],i)=>{b+=txt(943,126+i*71,label,13,p.muted)+txt(943,157+i*71,value??'—',26);});
 if(data) b+=txt(36,310,days[0]?.date+' → '+days.at(-1)?.date,12,p.muted)+txt(36,343,streak.longest?'Longest: '+streak.longestStart+' → '+streak.longestEnd:'No active streak in this window',13,p.accent)+txt(36,374,'Updated '+data.fetchedAt.slice(0,10)+' · public activity',11,p.muted);
 else b+=txt(36,329,'Sample data · contribution calendar awaiting first sync',14,p.muted);
 b+=txt(943,358,'Longest run highlighted',11,p.muted);
 await card('streak',1280,405,b,'Contribution calendar. '+(data?'Total '+data.calendar.totalContributions+', current '+streak.current+' days, longest '+streak.longest+' days.':'Sample data: contribution calendar not yet fetched.'));
 await card('projects',1280,108,section('07','Selected projects','Systems, algorithms, infrastructure and prototypes'),'Selected projects');
 for(const [i,project] of c.projects.entries()){
 b=txt(32,42,'0'+(i+1)+' / '+project.language.toUpperCase(),12,p.accent);
 for(let k=0;k<8;k++)b+=block(450+k%4*22,26+Math.floor(k/4)*22,15,p.grid[(k+i)%4+1],k*3);
 b+=txt(32,94,project.name,30);
 wrap(project.description,51).forEach((line,j)=>b+=txt(32,131+j*25,line,17,p.muted));
 if(project.collaborator)b+=txt(32,184,'With '+project.collaborator.name+' / @'+project.collaborator.username,13,p.accent);
 let x=32;
 project.tags.forEach((tag,j)=>{const w=tag.length*8+23;b+='<g class="build" style="--i:'+j*12+'">'+rect(x,204,w,28,p.grid[0],5)+txt(x+11,223,tag,12,p.text)+'</g>';x+=w+9;});
 if(project.repo)b+=txt(590,95,'↗',24,p.accent,'text-anchor="end"');
 await card('project-'+(i+1),630,264,b,project.name+' — '+project.description+(project.collaborator?' Built with '+project.collaborator.name+' (@'+project.collaborator.username+').':'')+' '+project.tags.join(', '));
 }
 for(const [i,link] of c.links.entries()){
 b=logo(link.icon,24,27,26,p.accent)+txt(68,46,link.label,17)+txt(271,45,'↗',18,p.muted,'text-anchor="end"');
 await card('link-'+(i+1),300,80,b,'Connect with Hamza: '+link.label);
 }
 b=txt(36,43,'$ git push origin main',17,p.text);
 for(let i=0;i<42;i++)b+=block(36+i*20,70,13,p.grid[Math.min(4,1+Math.floor(i/12))],i*1.7);
 b+=txt(1240,83,'Everything up-to-date',17,p.accent,'text-anchor="end"')+txt(36,133,'Built from small squares. Updated a little every day.',13,p.muted);
 await card('footer',1280,164,b,'git push origin main. Everything up-to-date.');
}
const picture=(id,width,alt,themeOverride)=>themeOverride?'<img src="cards/'+id+'-'+themeOverride+'.svg" width="'+width+'" alt="'+esc(alt)+'" />':'<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/'+id+'-dark.svg" /><img src="profile/cards/'+id+'-light.svg" width="'+width+'" alt="'+esc(alt)+'" /></picture>';
const lookup=id=>cards.find(c=>c.id===id);
const img=(id,width)=>picture(id,width,lookup(id).title);
const projectUrl=project=>project.repo?'https://github.com/'+(project.owner||c.username)+'/'+project.repo:null;
let readme='<!-- Generated by profile/render.mjs. Edit profile/config.json, then run npm run render. -->\n\n';
for(const id of ['header','about','stack'])readme+=img(id,'100%')+'\n\n';
readme+=img('stats','49%')+'\n'+img('languages','49%')+'\n\n'+img('streak','100%')+'\n\n'+img('projects','100%')+'\n\n';
for(let i=0;i<c.projects.length;i++){
 const url=projectUrl(c.projects[i]),content=img('project-'+(i+1),'49%');
 readme+=(url?'<a href="'+url+'">'+content+'</a>':content)+'\n'+(i%2||i===c.projects.length-1?'\n':'');
}
for(const project of c.projects)if(project.collaborator)readme+='\n<sub>'+esc(project.name)+' · built with <a href="https://github.com/'+esc(project.collaborator.username)+'">'+esc(project.collaborator.name)+' (@'+esc(project.collaborator.username)+')</a></sub>\n';
readme+='\n';
for(let i=0;i<c.links.length;i++)readme+='<a href="'+esc(c.links[i].url)+'">'+img('link-'+(i+1),'23%')+'</a>\n';
readme+='\n'+img('footer','100%')+'\n\n<sub>Public GitHub activity · [How this profile updates](profile/GUIDE.md) · [JetBrains Mono / OFL](profile/fonts/OFL.txt)</sub>\n';
await writeFile('README.md',readme);
const previewColumn=theme=>'<section class="'+theme+'"><h2>'+theme.toUpperCase()+'</h2><main>'+cards.map(({id,title})=>{
 const width=id.startsWith('link-')?'23%':id==='stats'||id==='languages'||id.startsWith('project-')?'49%':'100%';
 let content=picture(id,width,title,theme);
 if(id.startsWith('project-')){const url=projectUrl(c.projects[Number(id.slice(8))-1]);if(url)content='<a href="'+url+'">'+content+'</a>';}
 if(id.startsWith('link-'))content='<a href="'+esc(c.links[Number(id.slice(-1))-1].url)+'">'+content+'</a>';
 return content;
}).join('\n')+'</main></section>';
await writeFile('profile/preview.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hamza · GitHub profile preview</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui;background:#090607;color:#fff}header{padding:24px 32px;border-bottom:1px solid #402328}h1{font-size:22px;margin:0 0 8px}header p{margin:0;color:#c8acae}.themes{display:grid;grid-template-columns:1fr 1fr;gap:0}section{padding:24px;min-width:0}.light{background:#fff;color:#1e0b0c}.dark{background:#0d1117;color:#fbf3ec}h2{font-size:12px;letter-spacing:3px;margin:0 auto 20px;max-width:896px}main{max-width:896px;margin:auto;font-size:0;line-height:0}img{vertical-align:top;margin:0 .5% 14px;height:auto}a{display:contents}@media(max-width:1100px){.themes{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style><header><h1>Hamza / contribution squares</h1><p>Light and dark themes · generated SVG cards · linked project and contact cards open their destinations</p></header><div class="themes">'+previewColumn('light')+previewColumn('dark')+'</div></html>');
console.log('Rendered '+cards.length*2+' self-contained SVG cards, README.md and profile/preview.html.');
