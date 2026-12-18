import {useEffect,useRef,useState} from 'react'
import {Item,habits,starters,now,uid} from './model'
type Row={id:string,rev:string,data:Item|null}
type Change=Row&{base:string}
type MapRows=Record<string,Row>
const api='/api/records'
export function usePlanner(owner:string,initialName:string){
 const [rows,show]=useState<MapRows|null>(null)
 const [error,fail]=useState(''),[syncing,busy]=useState(false),[conflict,ask]=useState<Row|null>(null)
 const state=useRef<MapRows>({}),pending=useRef<Change[]>([]),running=useRef(false),paused=useRef(false)
 const key='tempo:pending:'+owner
 function persist(){
  try{if(pending.current.length)localStorage.setItem(key,JSON.stringify(pending.current))
  else localStorage.removeItem(key)}catch{}
 }
 function refresh(){
  const visible={...state.current}
  for(const c of pending.current)visible[c.id]=c
  show(visible)
 }
 async function sync(pull=false){
  if(running.current||paused.current)return
  running.current=true
  try{
   if(pull&&!pending.current.length){
    if(state.current.profile&&document.querySelector('dialog[open]'))return
    const response=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw Error()
    const res:{owner:string,rows:Row[]}=await response.json()
    if(res.owner!==owner)throw Error()
    if(state.current.profile&&!pending.current.length&&document.querySelector('dialog[open]'))return
    state.current=Object.fromEntries(res.rows.map(r=>[r.id,r]))
    if(!state.current.profile&&!pending.current.some(c=>c.id==='profile')){
     save({id:'profile',kind:'config',title:initialName.slice(0,32),date:now()})
    }
    refresh()
   }
   while(pending.current.length){
    const c=pending.current[0]
    const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...c,owner}),keepalive:JSON.stringify(c).length<18000,signal:AbortSignal.timeout(15000)})
    if(response.status===409){
     const server:Row=await response.json()
     if(c.id==='profile'&&!c.base&&server.data){
      state.current[c.id]=server;pending.current.shift();persist();continue
     }
     if(JSON.stringify(c.data)!==JSON.stringify(server.data)){
      paused.current=true;ask(server);return
     }
     state.current[c.id]=server
     for(const later of pending.current)if(later.base===c.rev)later.base=server.rev
    }else if(!response.ok)throw Error()
    else state.current[c.id]=c
    pending.current.shift(); persist()
   }
   if(state.current.profile)refresh()
   else if(pull&&!pending.current.length)setTimeout(()=>void sync(true),100)
   fail('');busy(false)
  }catch{
   fail(pending.current.length?'Changes waiting to sync':'Couldn’t refresh your planner')
  }finally{running.current=false}
 }
 function change(id:string,data:Item|null){
  const queue=pending.current
  const last=queue.findLastIndex(c=>c.id===id)
  const base=last<0?state.current[id]?.rev||'':queue[last].rev
  const update={id,data,base,rev:uid()}
  if(last>0) queue[last]={...update,base:queue[last].base}
  else queue.push(update)
  persist();busy(true);refresh();void sync()
 }
 function save(v:Item){change(v.id,{...v,updated:Date.now()})}
 function resolve(local:boolean){
  if(!conflict)return
  const queue=pending.current
  state.current[conflict.id]=conflict
  if(local)queue[0].base=conflict.rev
  else pending.current=queue.filter(c=>c.id!==conflict.id)
  persist();refresh();paused.current=false;ask(null);void sync(true)
 }
 useEffect(()=>{
  try{pending.current=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
  const retry=()=>{if(!document.hidden)void sync(true)}
  const start=async()=>{if(pending.current.length)await sync();await sync(true)}
  void start()
  const timer=setInterval(retry,20000)
  window.addEventListener('online',retry)
  document.addEventListener('visibilitychange',retry)
  if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{})
  return ()=>{clearInterval(timer);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
 },[key])
 const profile=rows?.profile?.data
 const items=rows&&profile?[...habits,...(profile.clear?[]:starters(profile.date!))].filter(v=>!rows[v.id]).concat(Object.values(rows).flatMap(r=>r.data?[r.data]:[])):[]
 return {profile,items,save,remove:(id:string)=>change(id,null),retry:()=>sync(true),syncing,error,conflict,resolve,local:pending.current[0]?.data}
}

