export function allocate(languages) {
 const total=languages.reduce((s,l)=>s+l.size,0);
 if(!total)return [];
 const entries=languages.map((l,index)=>({...l,index,exact:l.size/total*100,count:Math.floor(l.size/total*100)}));
 let remaining=100-entries.reduce((s,l)=>s+l.count,0);
 for(const e of [...entries].sort((a,b)=>(b.exact-b.count)-(a.exact-a.count)||a.index-b.index))if(remaining-->0)e.count++;
 return entries;
}
export function streaks(days,today=new Date().toISOString().slice(0,10)) {
 const valid=days.filter(d=>d.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
 const counts=new Map(valid.map(d=>[d.date,d.contributionCount]));
 const previous=s=>new Date(Date.parse(s+'T00:00:00Z')-86400000).toISOString().slice(0,10);
 let current=0,date=counts.get(today)>0?today:previous(today);
 while(counts.get(date)>0){current++;date=previous(date);}
 let longest=0,run=0,start=null,longestStart=null,longestEnd=null,prev=null;
 for(const d of valid){
  if(d.contributionCount>0){
   if(prev===previous(d.date))run++;else{run=1;start=d.date;}
   if(run>longest){longest=run;longestStart=start;longestEnd=d.date;}
   prev=d.date;
  }else{run=0;prev=null;}
 }
 return {current,longest,longestStart,longestEnd};
}
