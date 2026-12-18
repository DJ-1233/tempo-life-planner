import {useRef,useState,useEffect} from 'react'
import {Activity,Check,ChevronRight,Droplets,Dumbbell,FileUp,Footprints,HeartPulse,Minus,Moon,Plus,RefreshCw,Settings2,Target,Trash2,X} from 'lucide-react'
import {Item,fmt,loggedSession,move,newest,range,uid,week} from './model'
import {Actions,Dialog,useApp} from './ui'
import {History,Reading,metricNames,valueText,readNoop} from './noop'
function Ring({ratio,children}:{ratio:number,children:React.ReactNode}){
 return <div className={ratio>0?"ring":"ring zero"}><svg viewBox="0 0 64 64" aria-hidden><circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="28" pathLength="100" strokeDasharray={Math.min(100,ratio*100)+' 100'}/></svg>{children}</div>
}
export function Water(){
 const {today,items,save,remove}=useApp()
 const [active,set]=useState(false),[qty,amount]=useState('250')
 const logs=items.filter(v=>v.kind==='tick'&&v.tag==='Water').sort(newest)
 const goal=Number(items.find(v=>v.id==='waterGoal')?.title||2000)
 const total=(d:string)=>logs.filter(v=>v.date===d).reduce((n,v)=>n+Number(v.title),0)
 const current=total(today),last=logs.find(v=>v.date===today)
 const drink=(ml:number)=>save({id:uid(),title:String(ml),kind:'tick',tag:'Water',date:today})
 return <section className="panel water">
 <div className="between"><button className="waterInfo" onClick={()=>set(true)} aria-label="Water details">
 <Ring ratio={current/goal}><Droplets/></Ring>
 <span><small>Water</small><strong>{current.toLocaleString('en-GB')} <small>/ {goal.toLocaleString('en-GB')} ml</small></strong></span></button>
 <button className="icon" aria-label="Water settings" onClick={()=>set(true)}><Settings2/></button></div>
 <div className="drinkRow"><button className="icon" disabled={!last} aria-label="Undo last drink" onClick={()=>last&&remove(last.id)}><Minus/></button>
 {[250,500].map(n=><button key={n} onClick={()=>drink(n)}>+ {n} ml</button>)}<button onClick={()=>set(true)}>Custom</button></div>
 {active&&<Dialog title="Water tracker" close={()=>set(false)}><div className="stack">
 <form className="inline" onSubmit={e=>{e.preventDefault();drink(Number(qty));set(false)}}><label className="grow">Drink size (ml)<input type="number" required value={qty} min="1" max="10000" onChange={e=>amount(e.target.value)}/></label><button className="primary">Add water</button></form>
 <form className="inline" onSubmit={e=>{e.preventDefault();save({id:'waterGoal',kind:'config',title:String(new FormData(e.currentTarget).get('goal'))});set(false)}}><label className="grow">Daily goal (ml)<input type="number" name="goal" required defaultValue={goal} min="1" max="50000"/></label><button className="secondary">Save goal</button></form>
 <h3>Last 7 days</h3>{range(7).map(i=>{const d=move(today,-i);return <div className="inline" key={d}><small>{fmt(d,'d MMM')}</small><div className="track"><i style={{width:Math.min(100,total(d)/goal*100)+'%'}}/></div><small>{total(d)} ml</small></div>})}
 {last&&<><h3>Today’s drinks</h3>{logs.filter(v=>v.date===today).map(v=><div className="between" key={v.id}><span>{v.title} ml · {new Date(v.updated!).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</span><button className="icon" aria-label="Remove drink" onClick={()=>remove(v.id)}><Trash2/></button></div>)}</>}
 </div></Dialog>}
 </section>
}
type Handle=FileSystemFileHandle & {requestPermission:()=>Promise<string>,queryPermission:()=>Promise<string>}
async function fileLink(key:string,handle?:Handle|null):Promise<Handle|undefined>{
 const req=indexedDB.open('tempo-source',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('links')
 return new Promise((resolve,reject)=>{
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const db=req.result
 try{
 const tx=db.transaction('links','readwrite'),store=tx.objectStore('links')
 const read=handle===undefined?store.get(key):handle===null?store.delete(key):store.put(handle,key)
 tx.oncomplete=()=>{db.close();resolve(read.result as Handle)}
 tx.onabort=()=>reject(tx.error)
 }catch(e){db.close();reject(e)}
 }
 })
}
const keys=(r:Reading)=>Object.keys(r) as (keyof Reading)[]
function Measurements({data}:{data:Reading}){
 return <div className="readings">{keys(data).map(k=><div key={k}><small>{metricNames[k]}</small><b>{valueText(k,data[k]!)}</b></div>)}</div>
}
function mergedDays(history:History,preview:History){
 const merged={...history}
 for(const [d,v] of Object.entries(preview))merged[d]={...history[d],...v}
 return JSON.stringify(Object.fromEntries(Object.keys(merged).sort().slice(-90).map(d=>[d,merged[d]])))
}
export function Fitness({owner}:{owner:string}){
 const {items,today,save,remove,notify}=useApp()
 const [dialog,open]=useState(''),[error,fail]=useState(''),[preview,show]=useState<History|null>(null)
 const [auto,setAuto]=useState(false),[warning,warn]=useState(false)
 const automaticKey='tempo:auto:'+owner
 function changeAuto(on:boolean){
 setAuto(on);warn(false)
 try{if(on)localStorage.setItem(automaticKey,'yes');else localStorage.removeItem(automaticKey)}catch{}
 }
 const [handle,link]=useState<Handle>(),[toLink,remember]=useState<Handle>(),[confirm,ask]=useState(false)
 const input=useRef<HTMLInputElement>(null)
 const config=items.find(v=>v.id==='fitness')
 const stored=items.find(v=>v.id==='noop')
 const history:History=JSON.parse(stored?.details||'{}')
 const dates=Object.keys(history).sort().reverse()
 const [chosen,choose]=useState('')
 const last=dates[0],day=history[chosen]?chosen:last,r=history[last]
 const workouts=items.filter(v=>loggedSession(v)&&week(today).includes(v.date!)).length
 const target=Number(config?.title||3),steps=Number(config?.subject||8000),sleep=Number(config?.tag||8)
 const goalVals=[['Workouts',workouts,target,'this week',Dumbbell],['Steps',r?.steps,steps,'per day',Footprints],['Sleep',r?.sleep!=null?Math.round(r.sleep/6)/10:undefined,sleep,'hours',Moon]] as const
 useEffect(()=>{fileLink(owner).then(h=>{link(h);if(h&&localStorage.getItem(automaticKey)==='yes')setAuto(true)}).catch(()=>{})},[owner])
 const capture=useRef({history,save,stored})
 capture.current={history,save,stored}
 useEffect(()=>{
 if(!handle||!auto||!stored)return
 let mounted=true,loading=false
 async function update(){
 if(!handle||loading||document.hidden||document.querySelector('dialog[open]'))return
 loading=true
 try{
 if(await handle.queryPermission()!=='granted')throw Error()
 const file=await handle.getFile()
 const readings=await readNoop(file)
 if(!mounted)return
 const target=capture.current
 if(!target.stored)return
 const details=mergedDays(target.history,readings)
 if(details!==target.stored.details)target.save({...target.stored,details})
 warn(false)
 }catch{if(mounted)warn(true)}finally{loading=false}
 }
 void update()
 const timer=setInterval(update,120000)
 document.addEventListener('visibilitychange',update)
 return ()=>{mounted=false;clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[handle,auto,!!stored])
 const picker=(window as unknown as {showOpenFilePicker?:(opts:object)=>Promise<Handle[]>}).showOpenFilePicker
 const close=()=>{open('');fail('');show(null);remember(undefined);ask(false)}
 const read=async(file:File,h?:Handle)=>{
  try{fail('');show(null);remember(h);const data=await readNoop(file);show(data)}catch(e){fail(e instanceof Error?e.message:'Couldn’t read this file.')}
 }
 const pick=async(refresh:boolean)=>{
 try{
 const file=refresh?handle:picker?(await picker.call(window,{multiple:false}))[0]:undefined
 if(!file||refresh&&await file.requestPermission()!=='granted')throw Error()
 await read(await file.getFile(),file)
 }catch(e){if((e as Error).name!=='AbortError')fail('Choose the file again using Import file.')}
 }
 const commit=async()=>{
 if(!preview)return
 save({id:'noop',kind:'config',title:'NOOP',details:mergedDays(history,preview)})
 if(toLink)changeAuto(false)
 choose('')
 if(toLink)try{await fileLink(owner,toLink);link(toLink)}catch{notify('Imported once. This browser can’t keep the file linked.')}
 close()
 }
 const selected=preview?Object.keys(preview).sort().reverse():[]
 return <section className="panel fitness">
 <div className="between panelHead"><h2><Target/>Fitness goals</h2><button className="icon soft" aria-label="Edit fitness goals" onClick={()=>open('goals')}><Settings2/></button></div>
 <div className="goalGrid">{goalVals.map(([title,n,max,unit,Icon])=><div className="goal" key={title}><Ring ratio={(n||0)/max}><Icon/></Ring><div><small>{title}</small><strong>{n?.toLocaleString('en-GB')??'–'} <small>/ {max.toLocaleString('en-GB')}</small></strong><small>{unit}</small></div></div>)}</div>
 {r&&<><div className="between readingDate"><small>Latest NOOP readings · {fmt(last,'d MMM yyyy')}</small></div>
 <Measurements data={Object.fromEntries(Object.entries(r).filter(([k])=>!['steps','sleep','windows'].includes(k)))}/></>}
 <button className="noopButton" onClick={()=>open('noop')}><HeartPulse size={18}/>{r?'NOOP data & imports':'Import from NOOP'}{handle&&auto&&<small>{warning?'Refresh needed':'Auto-refresh on'}</small>}<ChevronRight size={17}/></button>
 {dialog==='goals'&&<Dialog title="Fitness goals" close={close}><form className="stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget)
 save({id:'fitness',kind:'config',title:String(f.get('workouts')),subject:String(f.get('steps')),tag:String(f.get('sleep'))});close()}}>
 <label>Workouts per week<input type="number" required name="workouts" defaultValue={target} min="1" max="100"/></label>
 <label>Steps per day<input type="number" required name="steps" defaultValue={steps} min="1" max="300000"/></label>
 <label>Sleep per night (hours)<input type="number" required name="sleep" defaultValue={sleep} min="0.1" max="24" step="0.1"/></label>
 <small>Workouts use your Gym logs. Steps and sleep use the latest day in your NOOP export.</small>
 <Actions text="Save goals"/></form></Dialog>}
 {dialog==='noop'&&<Dialog title="NOOP fitness data" close={close}><div className="stack">
 {r&&!preview&&<><select aria-label="NOOP reading date" value={day} onChange={e=>choose(e.target.value)}>{dates.map(d=><option key={d} value={d}>{fmt(d,'EEE, d MMM yyyy')}</option>)}</select><Measurements data={history[day]}/></>}
 <p>Choose NOOP’s CSV export ZIP or its physiological_cycles.csv for sleep, recovery, strain and heart metrics.</p>
 <p>On iPhone, enable Export for Shortcuts in NOOP, leave the app and choose On My iPhone › NOOP › noop_sync.txt. Steps count only the intervals in that file.</p>
 <input hidden type="file" ref={input} accept=".zip,.csv,.txt,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=''}}/>
 <div className="fileButtons"><button className="secondary" onClick={()=>input.current?.click()}><FileUp size={17}/>Import file</button>
 {picker&&<button className="secondary" onClick={()=>pick(false)}>Link export file</button>}</div>
 {handle&&<><button className="secondary" onClick={()=>pick(true)}><RefreshCw size={16}/>Refresh linked file</button>
 {warning&&<small className="late">Can’t read the linked file. Refresh to grant access or link a new file.</small>}
 {r&&<label className="auto"><input type="checkbox" checked={auto} onChange={e=>changeAuto(e.target.checked)}/>Automatically save updated readings from {handle.name} while this dashboard is open on this device.</label>}</>}
 <small>NOOP stays on your device. {!auto&&<>Re-import {picker?'or refresh the linked file ':''}after each export.</>} Tempo saves up to 90 days of summaries to your private account once you confirm. The original file stays on your device.</small>
 {error&&<p className="danger" role="alert">{error}</p>}
 {preview&&<><h3>Review {selected.length} {selected.length===1?'day':'days'} · Latest {fmt(selected[0],'d MMM yyyy')}</h3>
 <Measurements data={preview[selected[0]]}/><small>Matching readings for the same date will be replaced.{toLink?' This browser will remember the file for manual refresh.':''}</small>
 <button className="primary" onClick={commit}>Save NOOP readings</button></>}
 {handle&&<button className="quiet" onClick={()=>{void fileLink(owner,null).catch(()=>{});link(undefined);changeAuto(false)}}>Unlink file</button>}
 {r&&!preview&&<button className="quiet danger" onClick={()=>{if(!confirm)return ask(true);remove('noop');void fileLink(owner,null).catch(()=>{});link(undefined);changeAuto(false);close()}}>{confirm?'Confirm removal':'Remove imported readings'}</button>}
 </div></Dialog>}
 </section>
}

