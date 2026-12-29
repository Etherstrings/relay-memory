import fs from 'node:fs';
import {analyze} from './analyze.mjs';
import {createHash} from 'node:crypto';
const [project,...files]=process.argv.slice(2);
const events=[];
function read(row,source){
 if(row.isMeta||row.isSidechain)return;
 let role,content;
 if(source==='Gemini'){role=({user:'user',gemini:'assistant'})[row.type];content=row.content;}
 else if(row.type==='event_msg'){source='Codex';role=({user_message:'user',agent_message:'assistant'})[row.payload?.type];content=row.payload?.message}
 else if(['assistant','user'].includes(row.type)){source='Claude';role=row.type;content=row.message?.content}
 if(!role)return;
 if(Array.isArray(content))content=content.filter(b=>!b.type||b.type==='text').map(b=>b.text).join('\n');
 if(typeof content!=='string')return;
 for(const line of content.split(/\r?\n/)){
  const m=line.match(/^\[relay:([\w.-]+):(plan|pause|resume|cancel|done|receipt|note)\]\s+(.+)$/);if(!m)continue;
  const [,task,action,text]=m,at=row.timestamp;
  const id=createHash('sha256').update(JSON.stringify([project,source,role,at,line])).digest('hex').slice(0,20);
  events.push({project,id,source,task,role,at,action,text});
 }
}
try{
 for(const f of files){
  const raw=fs.readFileSync(f,'utf8');
  if(f.endsWith('.json')){for(const row of JSON.parse(raw).messages)read(row,'Gemini')}
  else for(const line of raw.split(/\r?\n/))if(line.trim())read(JSON.parse(line));
 }
 if(!events.length)throw Error();
 const out=analyze({project,events});
 console.log(JSON.stringify({project,events:out.timeline},null,2));
}catch{console.error('No marked messages or invalid input. Check format, UTC offsets and event limits.');process.exitCode=2}
