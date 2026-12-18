'use client'
import {useEffect,useState} from 'react'
import {LayoutDashboard,Dumbbell,GraduationCap,CalendarDays,ListChecks,NotebookPen,Search,Settings,Plus,Check,CloudOff,ChevronRight,Download,Smartphone,LoaderCircle,Flame} from 'lucide-react'
import {usePlanner} from './store'
import {expiredPlan,fresh,Item,Kind,now,newest,fmt} from './model'
import {Actions,Context,Dialog,Empty,Glyph,labels,Modal,Page,pages,trackers,useApp} from './ui'
import {StreakDialog} from './history'
import Dashboard from './dashboard'
import {Calendar,School,ScheduleForm} from './schedule'
import {Gym,GymForm} from './gym'
import {Notes,Plans,NoteForm,PlanForm} from './organise'
const navIcons=[LayoutDashboard,Dumbbell,GraduationCap,CalendarDays,ListChecks,NotebookPen]
const sections={Dashboard,Gym,School,Calendar,Plans,Notes}
function Logo(){
 return <span className="brand"><svg viewBox="0 0 73 48" width="37" height="28" aria-hidden><path fill="currentColor" d="M0 48 19 0h15L15 48zm22 0L41 0h15L37 48zm22 0 14-35h15L59 48z"/></svg>Tempo</span>
}
function Quick({search=false}:{search?:boolean}){
 const {items,open,add}=useApp()
 const [query,set]=useState('')
 const results=items.filter(v=>v.kind!=='tick'&&v.kind!=='config'&&[v.title,v.subject,v.details,...v.steps?.map(s=>s.title)||[],...v.exercises?.map(x=>x.name)||[]].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort(newest)
 return <Dialog title={search?'Search planner':'Quick add'} close={()=>open(null)}>
 {search?<><div className="find"><Search size={18}/><input type="search" autoFocus placeholder="Search across all sections" aria-label="Search planner" value={query} onChange={e=>set(e.target.value)}/></div>
 {!results.length&&<Empty icon={Search} title="No matches"/>}
 {results.map(v=><button key={v.id} className="listButton" onClick={()=>open(v)}><Glyph v={v}/><span className="grow"><strong>{v.title||v.details?.slice(0,60)||'Untitled note'}</strong><small>{labels[v.kind]}{v.date?' · '+fmt(v.date):''}</small></span><ChevronRight/></button>)}</>:
 <div className="quickGrid">{(['task','event','birthday','school','session','habit','plan','note'] as Kind[]).map(k=><button key={k} onClick={()=>add(k)}><Glyph v={{kind:k,id:'',title:''}}/>{k==='school'?'Schoolwork':k==='session'?'Log workout':labels[k]}</button>)}</div>}
 </Dialog>
}
function Profile(){
 const {items,save,profile,open,notify}=useApp()
 const [name,set]=useState(profile.title)
 const [importing,setImporting]=useState(false),[importError,setImportError]=useState('')
 async function restore(file:File){
  setImporting(true);setImportError('')
  try{
   const data=await file.text()
   const response=await fetch('/api/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:data})
   const result=await response.json() as {error?:string}
   if(!response.ok)throw new Error(result.error||'Could not restore backup')
   location.reload()
  }catch(error){setImportError(error instanceof Error?error.message:'Could not restore backup')}
  finally{setImporting(false)}
 }
 const backup=()=>{
 const blob=new Blob([JSON.stringify(items,null,2)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tempo-'+now()+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return <Dialog title="Your planner" close={()=>open(null)}><form className="stack" onSubmit={e=>{e.preventDefault();if(name.trim()){save({...profile,title:name.trim()});open(null)}}}>
 <label>First name<input required maxLength={32} value={name} onChange={e=>set(e.target.value)}/></label>
 <h3><Smartphone size={18}/>Use on your phone</h3>
 <p>Open this link in Safari on iPhone or Chrome on Android. Enter the same planner access key. Choose Share on iPhone or the menu on Android, then Add to Home Screen or Install app.</p>
 <button type="button" className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin);notify('Planner link copied');open(null)}catch{window.prompt('Planner link',location.origin)}}}>Copy planner link</button>
 <button type="button" className="secondary" onClick={backup}><Download size={17}/>Export planner data</button>
 <label>Import planner backup<input type="file" accept=".json,application/json" disabled={importing} onChange={event=>{const file=event.currentTarget.files?.[0];if(file)void restore(file)}}/><small>Use a Tempo export to restore data to an empty planner.</small></label>
 {importError&&<p className="danger">{importError}</p>}
 <button type="button" className="secondary" onClick={async()=>{const response=await fetch('/api/logout',{method:'POST'});if(response.ok)location.href='/login'}}>Lock planner</button>
 <small>Changes sync across your signed-in devices.</small>
 <Actions text="Save changes"/></form></Dialog>
}
function HabitForm({item}:{item:Item}){
 const {items,save,remove,open}=useApp(),exists=items.some(v=>v.id===item.id)
 const [title,set]=useState(item.title),[tag,pick]=useState(item.tag||'Activity')
 return <Dialog title={exists?'Edit habit':'New habit'} close={()=>open(null)}>
 <form className="stack" onSubmit={e=>{e.preventDefault();if(title.trim()){save({...item,title:title.trim(),tag});open(null)}}}>
 <label>Daily habit<input autoFocus maxLength={90} required value={title} onChange={e=>set(e.target.value)} placeholder="Read before bed"/></label>
 <div className="choices">{Object.entries(trackers).map(([t,Icon])=><button type="button" aria-pressed={t===tag} aria-label={t} key={t} onClick={()=>pick(t)}><Icon className={t}/></button>)}</div>
 <Actions text="Save habit" onDelete={exists?()=>{remove(item.id);open(null)}:undefined}/></form></Dialog>
}
function Editor({view}:{view:Modal}){
 if(view==='search'||view==='quick')return <Quick search={view==='search'}/>
 if(view==='profile')return <Profile/>
 if(view==='streak')return <StreakDialog/>
 if(!view)return null
 if(view.kind==='history')return <StreakDialog initialHabit={view.id}/>
 const Form=view.kind==='note'?NoteForm:view.kind==='plan'?PlanForm:view.kind==='habit'?HabitForm:['weight','session','workout'].includes(view.kind)?GymForm:ScheduleForm
 return <Form key={view.id} item={view}/>
}
export default function Planner({owner,initialName}:{owner:string,initialName:string}){
 const {items,profile,save,remove,retry,syncing,error,conflict,resolve,local}=usePlanner(owner,initialName)
 const [page,setPage]=useState<Page>('Dashboard'),[today,setToday]=useState(now),[day,setDay]=useState(now)
 const [modal,open]=useState<Modal>(null),[toast,notify]=useState('')
 const go=(p:Page)=>{if(p==='Dashboard')setDay(now());location.hash=p.toLowerCase();setPage(p);window.scrollTo(0,0)}
 useEffect(()=>{
 const hash=()=>{setPage(pages.find(p=>p.toLowerCase()===location.hash.slice(1))||'Dashboard');open(null);window.scrollTo(0,0)}
 hash();window.addEventListener('hashchange',hash)
 const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();open('search')}}
 window.addEventListener('keydown',key)
 return ()=>{window.removeEventListener('hashchange',hash);window.removeEventListener('keydown',key)}
 },[])
 useEffect(()=>{
   let timer:number
   function refreshDay(){
     window.clearTimeout(timer)
     const date=now()
     if(date!==today){
       setToday(date)
       setDay(date)
     }
     const midnight=new Date()
     midnight.setHours(24,0,0,0)
     timer=window.setTimeout(refreshDay,Math.max(1,midnight.getTime()-Date.now()))
   }
   refreshDay()
   document.addEventListener('visibilitychange',refreshDay)
   window.addEventListener('pageshow',refreshDay)
   window.addEventListener('focus',refreshDay)
   return ()=>{
     window.clearTimeout(timer)
     document.removeEventListener('visibilitychange',refreshDay)
     window.removeEventListener('pageshow',refreshDay)
     window.removeEventListener('focus',refreshDay)
   }
 },[today])
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>notify(''),2600);return()=>clearTimeout(timer)},[toast])
 const syncBanner=error?<button className="syncError" onClick={retry}><CloudOff/>{error} · Retry</button>:null
 if(!profile&&!conflict)return <main className="loading"><Logo/>{syncBanner||<LoaderCircle className="spin"/>}</main>
 if(!profile)return <Dialog title="Pending changes" close={()=>resolve(false)}><button className="primary" onClick={()=>resolve(true)}>Use device version</button><button className="secondary" onClick={()=>resolve(false)}>Use saved version</button></Dialog>
 const Section=sections[page]
 // Retain completion records for the streak after a one-day plan leaves the UI.
 const visibleItems=items.filter(item=>!expiredPlan(item,today))
 return <Context.Provider value={{items:visibleItems,profile,today,save,remove,open,add:(k,d)=>open(fresh(k,d)),go,day,setDay,notify}}>
 <div className="top"><div className="wrap between">
 <button onClick={()=>go('Dashboard')} aria-label="Tempo home"><Logo/></button>
 <nav>{pages.map((p,i)=>{const Icon=navIcons[i];return <button key={p} aria-current={page===p?'page':undefined} onClick={()=>go(p)}><Icon size={17}/>{p}</button>})}</nav>
 <div className="utilities inline"><button className="icon" aria-label="Search" onClick={()=>open('search')}><Search/></button>
 <button className="avatar" aria-label="Profile and settings" onClick={()=>open('profile')}>{profile.title.slice(0,1).toUpperCase()}{syncing&&<i/>}</button></div>
 </div></div>
 <main className="wrap">{syncBanner}<Section owner={owner}/></main>
 {toast&&<div role="status" className="toast"><Check size={18}/>{toast}</div>}
 <Editor view={modal}/>
 {conflict&&<Dialog title="Two versions found" close={()=>{}}><div className="stack"><p>This entry changed on another device. Choose the version to keep.</p>
 <p>This device · {local?.title||'Untitled or deleted'} {local?.date||''} {local?.details?.slice(0,180)}</p><p>Other device · {conflict.data?.title||'Untitled or deleted'} {conflict.data?.date||''} {conflict.data?.details?.slice(0,180)}</p>
 <button onClick={()=>resolve(true)} className="primary">Keep this device’s version</button>
 <button onClick={()=>{open(null);resolve(false)}} className="secondary">Keep other version</button></div></Dialog>}
 </Context.Provider>
}


