import {ArrangeButton,ordered,Reorder} from './ordering'
import {useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,ClipboardList,ListChecks,NotebookPen,Pin,Plus,Search,Trash2,X} from 'lucide-react'
import {fmt,Item,move,newest,now,uid,week} from './model'
import {Actions,CheckButton,Dialog,Empty,Heading,PlusButton,useApp} from './ui'

export function Checklist({plan,date,compact=false}:{plan:Item,date:string,compact?:boolean}){
 const {items,today,save,remove,open}=useApp()
 const [expanded,show]=useState(false)
 const steps=plan.steps||[]
 const oneDay=plan.repeat==='OneDay'&&!!plan.date
 const upcoming=oneDay&&plan.date!>today
 const period=oneDay?plan.date!:plan.repeat==='Daily'?date:plan.repeat==='Weekly'?week(date)[0]:'once'
 const badge=oneDay
   ? (upcoming?'Tomorrow':'Today')+' · '+fmt(plan.date!,'d MMM')
   : plan.repeat==='Once'?'Checklist':plan.repeat
 const tick=(id:string)=>'step:'+id+':'+period
 const checks=new Set(items.filter(item=>item.link===plan.id).map(item=>item.id))
 const count=steps.filter(step=>checks.has(tick(step.id))).length
 const visible=compact&&!expanded?steps.slice(0,4):steps

 function toggle(step:{id:string,title:string}){
   const id=tick(step.id)
   if(checks.has(id))remove(id)
   else save({id,kind:'tick',date:oneDay?plan.date:period==='once'?today:date,link:plan.id,title:step.title})
 }
 return <section className={'panel routine'+(compact?' condensed':'')}>
   {compact&&oneDay&&<span className="badge orange planDay">{badge}</span>}
   {compact?<button className="widgetTitle" onClick={()=>open(plan)}><ListChecks size={20}/>{plan.title}</button>:
     <>
       <div className="between panelHead">
         <span className="badge orange">{badge}</span>
         <div className="inline">
           <ArrangeButton name={'steps in '+plan.title} rows={steps}
             commit={ids=>save({...plan,steps:ids.map(id=>steps.find(step=>step.id===id)!)})}/>
           <button className="quiet" onClick={()=>open(plan)}>Edit plan</button>
         </div>
       </div>
       <h2>{plan.title}</h2>
       {plan.details&&<p className="pre">{plan.details}</p>}
     </>}
   {steps.length>0&&<>
     <div className="progressLabel">
       <div className="track"><i style={{width:100*count/steps.length+'%'}}/></div>
       <span>{count} / {steps.length}</span>
     </div>
     {visible.map(step=>{
       const done=checks.has(tick(step.id))
       return <div key={step.id} className={'step '+(done?'done':'')}>
         <CheckButton disabled={upcoming} checked={done} label={step.title} onClick={()=>toggle(step)}/>
         <strong>{step.title}</strong>
       </div>
     })}
     {compact&&steps.length>4&&<button className="textBtn" onClick={()=>show(!expanded)}>
       {expanded?'Show less':'Show '+(steps.length-4)+' more'}
     </button>}
   </>}
 </section>
}

export function Plans(){
 const {items,today,add}=useApp()
 const [selected,select]=useState<string|null>(null)
 const d=selected||today
 const all=ordered(items,'plans',items.filter(v=>v.kind==='plan').sort(newest))
 const hasHistory=all.some(plan=>plan.repeat==='Daily'||plan.repeat==='Weekly')
 const plans=all.filter(plan=>!hasHistory||d===today||plan.repeat!=='OneDay')
 return <><Heading title="Plans" sub="Checklists, routines and strategies"><div className="inline"><Reorder name="plans" scope="plans" rows={plans} all={all}/><PlusButton onClick={()=>add('plan')}>New plan</PlusButton></div></Heading>
 {hasHistory&&<div className="inline tools"><button className="icon" aria-label="Previous day" onClick={()=>select(move(d,-1))}><ChevronLeft/></button><b>{d===today?'Today':fmt(d,'EEE, d MMM yyyy')}</b>
 <button className="icon" disabled={d>=today} aria-label="Next day" onClick={()=>select(move(d,1)===today?null:move(d,1))}><ChevronRight/></button></div>}
 {plans.length?<div className="gridCards">{plans.map(plan=><Checklist key={plan.id} plan={plan} date={d}/>)}</div>:<section className="panel"><Empty icon={ClipboardList} title="Make your first plan" text="Plan tomorrow, keep a checklist or build a daily or weekly routine."><PlusButton onClick={()=>add('plan')}>Create plan</PlusButton></Empty></section>}
 </>
}
export function PlanForm({item}:{item:Item}){
 const {items,save,remove,open,today}=useApp()
 const [v,set]=useState(item)
 const [schedule,choose]=useState<'Once'|'Daily'|'Weekly'|'Dated'|'Tomorrow'>(
   item.repeat==='OneDay'?'Dated':item.repeat==='Daily'||item.repeat==='Weekly'?item.repeat:'Once'
 )
 const target=schedule==='Tomorrow'?move(today,1):schedule==='Dated'?item.date:undefined
 const expired=!!target&&target<today
 const [steps,change]=useState(item.steps||[{id:uid(),title:''}])
 const exists=items.some(v=>v.id===item.id)
 return <Dialog title={exists?'Edit plan':'New plan'} close={()=>open(null)}>
 <form className="stack" onSubmit={e=>{e.preventDefault();if(!v.title.trim())return
 const date=schedule==='Tomorrow'?move(now(),1):target
 if(date&&date<now())return
 const repeat:Item['repeat']=schedule==='Tomorrow'||schedule==='Dated'?'OneDay':schedule
 save({...v,title:v.title.trim(),repeat,date:date||v.date,steps:steps.filter(s=>s.title.trim())})
 open(null)}}>
 <label>Plan name<input maxLength={160} required autoFocus value={v.title} placeholder="Morning routine or cricket strategy" onChange={e=>set({...v,title:e.target.value})}/></label>
 <label>Schedule
   <select value={schedule} onChange={e=>choose(e.target.value as typeof schedule)}>
     <option value="Once">Keep until deleted</option>
     {item.repeat==='OneDay'&&item.date&&<option value="Dated">
       {item.date===today?'Today only':item.date===move(today,1)?'Tomorrow only':fmt(item.date,'d MMM yyyy')}
     </option>}
     {!(item.repeat==='OneDay'&&item.date===move(today,1))&&<option value="Tomorrow">Tomorrow only</option>}
     <option value="Daily">Reset daily</option>
     <option value="Weekly">Reset weekly</option>
   </select>
   {target&&<small className={expired?'late':''}>
     {expired?'This plan has ended. Choose another schedule to keep it.':
       'Available '+fmt(target,'EEEE, d MMMM')+'. Disappears at the end of that day.'}
   </small>}
 </label>
 <label>Details<textarea placeholder="Write out your plan…" rows={4} maxLength={40000} value={v.details||''} onChange={e=>set({...v,details:e.target.value})}/></label>
 <div className="stack compact"><div className="between"><small>Steps (optional)</small><ArrangeButton name="steps" rows={steps} commit={ids=>change(ids.map(id=>steps.find(s=>s.id===id)!))}/></div>
 {steps.map((s,i)=><div className="inline" key={s.id}><input aria-label={'Step '+(i+1)} maxLength={220} placeholder={'Step '+(i+1)} value={s.title} onChange={e=>change(steps.map(a=>a.id===s.id?{...s,title:e.target.value}:a))}/><button aria-label="Remove step" className="icon" type="button" onClick={()=>change(steps.filter(a=>a.id!==s.id))}><X/></button></div>)}
 {steps.length<150&&<button className="textBtn" type="button" onClick={()=>change([...steps,{id:uid(),title:''}])}><Plus size={16}/>Add step</button>}</div>
 <Actions text="Save plan" onDelete={exists?()=>{remove(v.id);open(null)}:undefined}/>
 </form></Dialog>
}
export function Notes(){
 const {items,add,open}=useApp()
 const [q,search]=useState('')
 const all=ordered(items,'notes',items.filter(v=>v.kind==='note').sort(newest))
 const list=all.filter(v=>(v.title+' '+v.details).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
 const pinned=list.filter(note=>note.pinned),others=list.filter(note=>!note.pinned)
 return <><Heading title="Notes"><PlusButton onClick={()=>add('note')}>New note</PlusButton></Heading>
 <div className="noteTools"><div className="find"><Search size={18}/><input type="search" aria-label="Search notes" placeholder="Search notes" value={q} onChange={e=>search(e.target.value)}/></div>
 {pinned.length>1&&<Reorder name="pinned notes" scope="notes" rows={pinned} all={all}/>}
 {others.length>1&&<Reorder name="notes" scope="notes" rows={others} all={all}/>}</div>
 {list.length?<div className="gridCards">{list.map(v=><button key={v.id} className="panel noteCard" onClick={()=>open(v)}><div className="between"><h3>{v.title||'Untitled note'}</h3>{v.pinned&&<Pin size={16}/>}</div><p className="pre">{v.details}</p><small>{new Date(v.updated!).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</small></button>)}</div>:
 <section className="panel"><Empty icon={NotebookPen} title={q?'No matching notes':'Room for your thoughts'}>{!q&&<button className="secondary" onClick={()=>add('note')}>Write a note</button>}</Empty></section>}
 </>
}
export function NoteForm({item}:{item:Item}){
 const {items,open,save,remove}=useApp()
 const [v,set]=useState(item),[confirm,ask]=useState(false),[dirty,mark]=useState(false)
 const exists=items.some(a=>a.id===v.id)
 function flush(){
 if(!dirty)return
 if(v.title.trim()||v.details?.trim()||exists)save(v)
 mark(false)
 }
 useEffect(()=>{
 if(!dirty)return
 const t=setTimeout(flush,600)
 const hidden=()=>{if(document.hidden)flush()}
 window.addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',hidden)
 return ()=>{clearTimeout(t);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',hidden)}
 },[v,dirty])
 const edit=(p:Partial<Item>)=>{mark(true);set({...v,...p})}
 const close=()=>{flush();open(null)}
 return <Dialog wide title={exists?'Note':'New note'} close={close}><div className="noteEditor">
 <input aria-label="Note title" maxLength={200} placeholder="Untitled note" value={v.title} onChange={e=>edit({title:e.target.value})}/>
 <textarea aria-label="Note content" autoFocus maxLength={50000} placeholder="Start writing…" value={v.details||''} onChange={e=>edit({details:e.target.value})}/>
 <div className="between"><div className="inline"><button className={'icon '+(v.pinned?'accent':'')} aria-label="Pin note" aria-pressed={!!v.pinned} onClick={()=>edit({pinned:!v.pinned})}><Pin/></button>
 {exists&&<button className="danger icon" aria-label="Delete note" onClick={()=>confirm?(remove(v.id),open(null)):ask(true)}>{confirm?'Confirm delete':<Trash2/>}</button>}</div>
 <div className="inline"><small>{dirty?'Saving…':'Autosave on'}</small><button className="primary" onClick={close}>Done</button></div></div></div></Dialog>
}
