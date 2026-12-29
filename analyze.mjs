function check(ok,msg){if(!ok)throw Error(msg)}
function ts(s){
 check(typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)===s.slice(0,10),'Expected ISO date and timezone');return Date.parse(s)
}
export function clean(s){
 return s.replace(/\b(?:password|token|api[-_]?key|secret|authorization)\s*[:=]\s*[^\n]+/gi,'[hidden]').replace(/(?:sk-|ghp_|github_pat_|Bearer\s+)[\w.\-]{5,}/gi,'[hidden]').replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g,'[email]').replace(/(?:\/Users\/|\/home\/|[a-z]:\\Users\\)[^\s]+/gi,'[local path]').replace(/[\r\n\t]+/g,' ').trim();
}
export function analyze(d){
 const valid=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,96}$/.test(x);
 check(valid(d?.project)&&Array.isArray(d.events)&&d.events.length<=5000,'Invalid project or event list');
 const limit=d.asOf?ts(d.asOf):Infinity,seen=new Map(),groups=new Map(),timeline=[];
 for(const e of d.events){
  check(valid(e?.project),'Invalid project');
  if(e.project!==d.project||ts(e.at)>limit)continue;
  check([e.id,e.task,e.source].every(valid)&&['user','assistant'].includes(e.role)&&['plan','pause','resume','cancel','done','note','receipt'].includes(e.action)&&typeof e.text==='string'&&e.text.length<=2000&&e.text.trim(),'Invalid event');
  const row={id:e.id,at:e.at,project:e.project,task:e.task,source:e.source,action:e.action,role:e.role,text:clean(e.text)};
  const id=JSON.stringify([e.source,e.id]),fingerprint=JSON.stringify(row);
  check(!seen.has(id)||seen.get(id)===fingerprint,'Conflicting source ID');
  if(!seen.has(id))timeline.push(row);seen.set(id,fingerprint);
 }
 const priority=r=>r.role!=='user'||['note','receipt'].includes(r.action)?1:0;
 timeline.sort((a,b)=>ts(a.at)-ts(b.at)||priority(a)-priority(b)||a.id.localeCompare(b.id));
 for(const e of timeline){
  if(!groups.has(e.task))groups.set(e.task,{task:e.task,state:'unknown',decision:null,receipt:null,warnings:[],notes:[],lastUser:null});
  const g=groups.get(e.task);
  if(e.action==='receipt'){g.receipt=e;continue}
  if(e.action==='note'){g.notes.push(e);continue}
  if(e.role!=='user'){g.warnings.push('ignored_assistant_decision');continue}
  if(g.lastUser&&ts(g.lastUser.at)===ts(e.at)&&g.lastUser.action!==e.action){g.state='conflict';g.warnings.push('conflicting_decisions');g.decision=null;continue}
  g.lastUser=e;
  if(['paused','cancelled','done','conflict'].includes(g.state)&&['plan','done'].includes(e.action)){g.warnings.push('requires_resume');continue}
  if(e.action==='resume'||e.action==='plan')g.receipt=null;
  g.decision=e;
  g.state=({plan:'active',resume:'active',cancel:'cancelled',pause:'paused',done:g.receipt?'done':'unconfirmed'})[e.action];
 }
 const tasks=[...groups.values()].map(({lastUser,...g})=>g);
 return {project:d.project,asOf:d.asOf||null,review:tasks.some(g=>g.warnings.length||['unconfirmed','conflict','unknown'].includes(g.state)),tasks,timeline};
}
export function markdown(r){
 const quote=e=>e?e.at+' · '+e.source+' / '+e.id+' · '+e.text.replace(/[<>&\[\]_*#\x60]/g,x=>'&#'+x.charCodeAt(0)+';'):'—';
 return ['# '+r.project,'','Historical context only. Check current facts and permissions before acting.','As of '+(r.asOf||'end of input'),...r.tasks.flatMap(g=>['','## '+g.task+' · '+g.state,'- User decision — '+quote(g.decision),'- Last receipt — '+quote(g.receipt),...g.notes.map(n=>'- Note — '+quote(n)),...g.warnings.map(w=>'- Review — '+w)])].join('\n')+'\n';
}
