import {ordered,Reorder} from './ordering'
import {useState} from 'react'
import {ChevronLeft,ChevronRight,GraduationCap,CalendarDays,Plus,CalendarRange} from 'lucide-react'
import {addMonths,parseISO,getDaysInMonth} from 'date-fns'
import {fmt,Kind,Item,isAgenda,occurs,move,week,iso,sortTime,sortDate,range,fresh} from './model'
import {AgendaRow,CalendarDay,Empty,Heading,PlusButton,Tabs,tone,isDone,useApp,Dialog,Actions,labels} from './ui'
export function Calendar(){
 const {items,day,setDay,today,add}=useApp()
 const [mode,set]=useState('Month')
 const month=day.slice(0,7)+'-01'
 const start=week(month)[0]
 const offset=week(month).indexOf(month)
 const dates=range(7*Math.ceil((offset+getDaysInMonth(parseISO(month)))/7)).map(i=>move(start,i))
 const change=(n:number)=>setDay(mode==='Month'?iso(addMonths(parseISO(day),n)):move(day,n*7))
 const entries=(d:string)=>ordered(items,'day:'+d,items.filter(v=>isAgenda(v)&&occurs(v,d)).sort(sortTime))
 return <><Heading title="Calendar"><PlusButton onClick={()=>add('event',day)}>Add item</PlusButton></Heading>
 <div className="panel cal">
 <div className="between calBar"><div className="inline"><button className="icon" aria-label="Previous" onClick={()=>change(-1)}><ChevronLeft/></button><h2>{fmt(day,'MMMM yyyy')}</h2><button className="icon" aria-label="Next" onClick={()=>change(1)}><ChevronRight/></button></div>
 <div className="inline"><button className="secondary" onClick={()=>setDay(today)}>Today</button><Tabs tabs={['Month','Week']} value={mode} set={set}/></div></div>
 {mode==='Month'?<><div className="month">
 {dates.slice(0,7).map(d=><small key={d}>{fmt(d,'EEE')}</small>)}
 {dates.map(d=>{
 const list=entries(d)
 return <button key={d} aria-pressed={d===day} aria-label={fmt(d,'d MMMM yyyy')+', '+list.length+' items'} onClick={()=>setDay(d)} className={'day '+(d===today?'today ':'')+(d===day?'selected ':'')+(month.slice(0,7)!==d.slice(0,7)?'dim':'')}>
 <b>{fmt(d,'d')}</b><div>{list.slice(0,2).map(v=><span key={v.id} className={'calEvent '+tone(v)+(isDone(v,d,items)&&v.kind!=='session'?' strike':'')}>{v.time} {v.title}</span>)}{list.length>2&&<small>+{list.length-2}</small>}</div></button>
 })}</div><CalendarDay d={day}/></>:
 <div className="weekList">{week(day).map(d=><div key={d}><div className="between"><h3 className={d===today?'accent':''}>{fmt(d,'EEEE, d MMMM')}</h3><div className="inline"><Reorder name={'agenda for '+fmt(d)} scope={'day:'+d} rows={entries(d)}/><button aria-label={'Add on '+fmt(d)} className="icon" onClick={()=>add('event',d)}><Plus/></button></div></div>
 {entries(d).map(v=><AgendaRow key={v.id} v={v} date={d}/>)}</div>)}</div>}
 </div></>
}
export function School(){
 const {items,add,today}=useApp()
 const [filter,set]=useState('Open'),[subject,choose]=useState('All subjects')
 const all=ordered(items,'school',items.filter(v=>v.kind==='school').sort(sortDate))
 const subjects=Array.from(new Set(all.map(v=>v.subject!))).sort()
 const active=subjects.includes(subject)?subject:'All subjects'
 const list=all.filter(v=>(active==='All subjects'||v.subject===active)&&(filter==='Completed'?v.completed:!v.completed&&(filter==='Open'||filter==='Overdue'&&v.date!<today||filter==='Tests'&&['Exam','Test'].includes(v.tag!))))
 const overdue=all.filter(v=>!v.completed&&v.date!<today).length
 return <><Heading title="School" sub={all.filter(v=>!v.completed).length+' open · '+overdue+' overdue'}><PlusButton onClick={()=>add('school')}>Add work</PlusButton></Heading>
 <section className="panel">
 <div className="between tools"><Tabs tabs={['Open','Tests','Overdue','Completed']} set={set} value={filter}/>
 <div className="inline subjectTools"><Reorder name="schoolwork" scope="school" rows={list} all={all}/><select aria-label="Filter by subject" value={active} onChange={e=>choose(e.target.value)}>{['All subjects',...subjects].map(s=><option key={s}>{s}</option>)}</select></div></div>
 {list.length?list.map(v=><AgendaRow key={v.id} v={v} showDate/>):<Empty icon={GraduationCap} title={all.length?'No matching work':'Start your school planner'} text="Track homework, tests, exams and projects by subject."><button className="secondary" onClick={()=>add('school')}>Add schoolwork</button></Empty>}
 </section></>
}
export function ScheduleForm({item}:{item:Item}){
 const {items,open,save,remove}=useApp(),exists=items.some(v=>v.id===item.id)
 const [v,set]=useState(item)
 const edit=(p:Partial<Item>)=>set({...v,...p})
 const school=v.kind==='school',bday=v.kind==='birthday'
 return <Dialog title={school?(exists?'Edit schoolwork':'Add schoolwork'):(exists?'Edit item':'Add to calendar')} close={()=>open(null)}>
 <form className="stack" onSubmit={e=>{e.preventDefault()
 if(!v.title.trim()||school&&!v.subject?.trim())return
 save({...v,title:v.title.trim(),subject:v.subject?.trim(),tag:school?v.tag||'Homework':v.tag,repeat:bday?'Yearly':v.repeat});open(null)}}>
 {!school&&<Tabs tabs={['Task','Event','Birthday']} value={labels[v.kind]} set={s=>edit({kind:s.toLowerCase() as Kind,tag:undefined,time:s==='Birthday'?'':v.time,repeat:undefined,completed:undefined})}/>}
 <label>{bday?'Name or birthday title':'Title'}<input autoFocus required maxLength={180} placeholder={school?'What do you need to do?':bday?'Sam’s birthday':'Add a title'} value={v.title} onChange={e=>edit({title:e.target.value})}/></label>
 {school&&<div className="fields"><label>Subject<input required list="subjects" value={v.subject||''} placeholder="Maths" maxLength={60} onChange={e=>edit({subject:e.target.value})}/><datalist id="subjects">{Array.from(new Set(items.filter(i=>i.subject).map(i=>i.subject))).map(s=><option key={s} value={s}/>)}</datalist></label>
 <label>Type<select value={v.tag||'Homework'} onChange={e=>edit({tag:e.target.value})}>{['Homework','Assignment','Test','Exam','Project','Revision','Task'].map(t=><option key={t}>{t}</option>)}</select></label></div>}
 <div className="fields"><label>{school?'Due date':'Date'}<input type="date" min="0001-01-01" max="9999-12-31" required value={v.date||''} onChange={e=>edit({date:e.target.value})}/></label>
 {!bday&&<label>Time (optional)<input type="time" value={v.time||''} onChange={e=>edit({time:e.target.value})}/></label>}
 {bday&&<p>Repeats every year</p>}</div>
 {v.kind==='event'&&<div className="fields"><label>Category<select value={v.tag||'Event'} onChange={e=>edit({tag:e.target.value})}>{['Event','Gym','Sport','Personal','Family'].map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Repeat<select value={v.repeat||'Once'} onChange={e=>edit({repeat:e.target.value as Item['repeat'],completed:undefined})}>{['Once','Daily','Weekly','Yearly'].map(t=><option key={t}>{t}</option>)}</select></label></div>}
 <label>Details<textarea rows={3} placeholder="Add notes or a location" value={v.details||''} maxLength={10000} onChange={e=>edit({details:e.target.value})}/></label>
 {exists&&v.repeat&&v.repeat!=='Once'&&<small>Changes apply to the whole series.</small>}
 <Actions text={exists?'Save changes':school?'Add work':'Save item'} onDelete={exists?()=>{remove(item.id);open(null)}:undefined}/>
 </form></Dialog>
}

