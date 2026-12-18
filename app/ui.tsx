import {ordered,Reorder} from './ordering'
import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {Activity,BookOpen,Cake,CalendarDays,Check,ChevronLeft,ChevronRight,CircleCheck,Clock3,Droplets,Dumbbell,Flame,GraduationCap,Heart,Leaf,ListChecks,Minus,Moon,NotebookPen,Plus,Sun,Trash2,X,Zap} from 'lucide-react'
import {Item,Kind,fmt,move,occurs,sortTime,week,isAgenda,loggedSession} from './model'
export const pages=['Dashboard','Gym','School','Calendar','Plans','Notes'] as const
export type Page=typeof pages[number]
export type Modal=Item|{kind:'history',id:string}|'profile'|'search'|'quick'|'streak'|null
export type Store={items:Item[],profile:Item,today:string,save:(v:Item)=>void,remove:(id:string)=>void,open:(m:Modal)=>void,add:(kind:Kind,date?:string)=>void,go:(p:Page)=>void,notify:(message:string)=>void,day:string,setDay:(d:string)=>void}
export const Context=createContext<Store>(null!)
export const useApp=()=>useContext(Context)
export const labels:Record<Kind,string>={task:'Task',event:'Event',birthday:'Birthday',school:'School',workout:'Workout plan',session:'Workout',plan:'Plan',note:'Note',habit:'Habit',tick:'Check-in',config:'Profile',weight:'Body weight'}
export const icons={task:CircleCheck,event:CalendarDays,birthday:Cake,school:GraduationCap,workout:Dumbbell,session:Dumbbell,plan:ListChecks,note:NotebookPen,habit:Flame,tick:Check,config:Sun,weight:Activity}
export const trackers={Water:Droplets,Activity:Activity,Reading:BookOpen,Sleep:Moon,Mind:Leaf,Health:Heart,Energy:Zap,Sun:Sun}
export function tone(v:Item){
 if(v.kind==='event'&&v.tag==='Gym'||['session','workout'].includes(v.kind))return 'orange'
 if(v.kind==='school'||v.kind==='note')return 'violet'
 if(v.kind==='event'&&v.tag==='Sport'||['task','plan','habit'].includes(v.kind))return 'green'
 if(v.kind==='birthday')return 'pink'
 return 'blue'
}
export function Glyph({v}:{v:Item}){
 const Icon=v.kind==='event'&&v.tag==='Gym'?Dumbbell:v.kind==='event'&&v.tag==='Sport'?Activity:icons[v.kind]
 return <span className={'glyph '+tone(v)}><Icon size={19}/></span>
}
export function PlusButton({children,onClick}:{children:React.ReactNode,onClick:()=>void}){return <button className="primary" onClick={onClick}><Plus size={18} strokeWidth={2.5}/>{children}</button>}
export function Heading({title,sub,children}:{title:string,sub?:string,children?:React.ReactNode}){return <div className="heading between"><div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div>{children}</div>}
export function Empty({icon:Icon,title,text,children}:{icon:typeof Plus,title:string,text?:string,children?:React.ReactNode}){return <div className="empty"><Icon size={27}/><h3>{title}</h3>{text&&<p>{text}</p>}{children}</div>}
export function Tabs({tabs,value,set}:{tabs:string[],value:string,set:(s:string)=>void}){return <div className="tabs">{tabs.map(t=><button key={t} aria-pressed={t===value} onClick={()=>set(t)}>{t}</button>)}</div>}
export function Dialog({title,close,children,wide=false}:{title:string,close:()=>void,children:React.ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} className={wide?'wide':''} aria-label={title}>
 <header className="between"><h2>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={close}><X/></button></header>{children}</dialog>
}
export function Actions({text='Save',onDelete}:{text?:string,onDelete?:(()=>void)}){
 const [confirm,set]=useState(false)
 return <div className="actions between">{onDelete?(confirm?<button type="button" className="danger" onClick={()=>onDelete()}>Confirm delete</button>:<button className="icon danger" type="button" aria-label="Delete" onClick={()=>set(true)}><Trash2/></button>):<span/>}<button type="submit" className="primary">{text}</button></div>
}
export function CheckButton({checked,label,onClick,disabled=false}:{checked:boolean,label:string,onClick:()=>void,disabled?:boolean}){
 return <button className="check" aria-label={label} aria-pressed={checked} disabled={disabled} onClick={onClick}><span>{checked&&<Check size={14} strokeWidth={3}/>}</span></button>
}
export function occurrenceId(v:Item,d:string){return 'occurrence:'+v.id+':'+d}
export function isDone(v:Item,d:string,items:Item[]){
 return !!loggedSession(v)||(v.kind==='event'&&v.repeat&&v.repeat!=='Once'?items.some(t=>t.id===occurrenceId(v,d)):!!v.completed)
}
export function AgendaRow({v,showDate=false,date}:{v:Item,showDate?:boolean,date?:string}){
 const {today,save,open,items,remove}=useApp()
 const d=date||v.date||today,checked=isDone(v,d,items)
 function toggle(){
 if(v.kind==='event'&&v.repeat&&v.repeat!=='Once'){
 const id=occurrenceId(v,d)
 if(checked)remove(id)
 else save({id,kind:'tick',title:v.title,link:v.id,date:today})
 }else save({...v,completed:v.completed?undefined:today})
 }
 const tag=v.kind==='event'&&v.tag?v.tag:v.kind==='session'?'Gym':labels[v.kind]
 const late=showDate&&v.date!<today&&!v.completed
 return <div className={'agendaRow '+(checked&&v.kind!=='session'?'done':'')}>
 {v.kind!=='session'&&v.kind!=='birthday'?<CheckButton checked={checked} label={'Complete '+v.title} onClick={toggle}/>:<span className="rowSym">{v.kind==='session'?<Dumbbell/>:<Cake/>}</span>}
 <button className="rowBody" onClick={()=>open(v)}>
 <span className="grow"><strong>{v.title}</strong>{showDate&&<small>{v.subject} · {v.tag}</small>}</span>
 {!showDate&&<span className={'badge '+tone(v)}>{tag}</span>}
 <span className={'when '+(late?'late':'')}>{showDate?(v.date===today?'Today':fmt(v.date!,'d MMM yyyy')):<Clock3 size={14}/>}{showDate?(v.time?' · '+v.time:''):(v.time||'All day')}</span></button></div>
}
export function CalendarDay({d}:{d:string}){
 const {items,add}=useApp()
 const list=ordered(items,'day:'+d,items.filter(v=>isAgenda(v)&&occurs(v,d)).sort(sortTime))
 return <><div className="between panelHead"><h2>{fmt(d,'EEEE, d MMMM')}</h2><div className="inline"><Reorder name="agenda" scope={'day:'+d} rows={list}/><button aria-label="Add item" className="icon" onClick={()=>add('task',d)}><Plus/></button></div></div>
 {list.length?list.map(v=><AgendaRow key={v.id} v={v} date={d}/>):<Empty icon={CalendarDays} title="Nothing scheduled"><button className="secondary" onClick={()=>add('event',d)}>Add an event</button></Empty>}</>
}
export function WeekStrip({d,set}:{d:string,set:(s:string)=>void}){
 const {items,today}=useApp()
 return <div className="week"><button aria-label="Previous week" onClick={()=>set(move(d,-7))}><ChevronLeft/></button>
 {week(d).map(s=><button key={s} onClick={()=>set(s)} className={(s===d?'selected ':'')+(s===today?'today ':'')+(items.some(v=>isAgenda(v)&&occurs(v,s))?'planned':'')} aria-label={fmt(s,'EEEE d MMMM')} aria-pressed={s===d}><span>{fmt(s,'EEE')}</span><b>{fmt(s,'d')}</b></button>)}
 <button aria-label="Next week" onClick={()=>set(move(d,7))}><ChevronRight/></button></div>
}
