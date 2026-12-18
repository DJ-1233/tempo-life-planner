import {useState} from 'react'
import {ordered,Reorder} from './ordering'
import {Board,WidgetSettings} from './widgets'
import {CalendarDays,Check,ChevronRight,Flame,Plus,Sun,Trophy,ListChecks,PanelsTopLeft,Activity,Droplets} from 'lucide-react'
import {activeDays,habitDates,trackingStart,fmt,week,streaks,occurs,sortTime,isAgenda} from './model'
import {AgendaRow,CheckButton,Empty,PlusButton,WeekStrip,isDone,trackers,useApp} from './ui'

function Agenda(){
 const {day,setDay,today,items,add,save,profile}=useApp()
 const list=ordered(items,'day:'+day,items.filter(v=>isAgenda(v)&&occurs(v,day)).sort(sortTime))
 const [expandedDay,expand]=useState('')
 const long=list.length>7, expanded=expandedDay===day
 const shown=long&&!expanded?list.slice(0,7):list
 const done=list.filter(v=>isDone(v,day,items)).length
 const total=list.filter(v=>v.kind!=='birthday').length
 const pct=total?Math.round(done/total*100):0
 const examples=list.some(v=>v.id.startsWith('example')&&!v.updated)
 return <section className="panel agenda">
 <div className="between panelHead"><h2><ListChecks/>{day===today?'Today’s plan':fmt(day,'EEE, d MMM')}</h2>
 <div className="inline">{day!==today&&<button className="textBtn" onClick={()=>setDay(today)}>Today</button>}
 <Reorder name="agenda" scope={'day:'+day} rows={list}/>
 <button className="icon soft" aria-label="Add to agenda" onClick={()=>add('task',day)}><Plus/></button></div></div>
 <WeekStrip d={day} set={setDay}/>
 {list.length?<><div className="progressLabel"><span>{done} of {total} completed</span><div className="track"><i style={{width:pct+'%'}}/></div><b>{pct}%</b></div>
 {shown.map(v=><AgendaRow key={v.id} v={v} date={day}/>)}
 {long&&<button className="expandDay" aria-expanded={expanded} onClick={()=>expand(expanded?'':day)}>
   {expanded?'Show less':'Show all '+list.length+' items'}
 </button>}
 <div className="between footerRow"><button className="textBtn" onClick={()=>add('task',day)}><Plus size={17}/>Add item</button>{examples&&<button className="quiet" onClick={()=>save({...profile,clear:true})}>Clear examples</button>}</div></>:
 <Empty icon={CalendarDays} title="Your day is open" text="Add a task, an event or a birthday."><PlusButton onClick={()=>add('task',day)}>Add item</PlusButton></Empty>}
 </section>
}
function Streak(){
 const {items,today,profile,open,save,remove}=useApp()
 const {days,automatic,exclusions}=activeDays(items,trackingStart(profile,today),today)
 const {current,best}=streaks(days,today)
 const id='checkin:'+today,active=days.has(today)
 function checkIn(){
   if(active){open('streak');return}
   if(exclusions.has(today)&&automatic.has(today))remove(id)
   else save({id,date:today,title:'Check-in',kind:'tick'})
 }
 return <section className="panel streak">
 <div className="between">
 <button className="streakTitle" onClick={()=>open('streak')}><span className="fire"><Flame size={36} strokeWidth={1.5} fill="currentColor"/></span>
 <span><small>Daily streak</small><strong>{current} {current===1?'day':'days'}</strong></span></button>
 <button className={'checkin '+(active?'checked':'')} onClick={checkIn}>
 {active?<Check size={17}/>:<Plus size={17}/>}{active?'Checked in':'Check in'}</button></div>
 <button className="streakWeek" aria-label="View streak history" onClick={()=>open('streak')}>{week(today).map(d=><span key={d} className={days.has(d)?'lit':d===today?'now':''}><i/>{fmt(d,'EEE')}</span>)}</button>
 <button className="best" onClick={()=>open('streak')}><Trophy size={15}/>Best streak <b>{best} {best===1?'day':'days'}</b><ChevronRight size={16}/></button>
 </section>
}
function Habits(){
 const {items,today,profile,open,save,remove,add}=useApp()
 const list=ordered(items,'habits',items.filter(v=>v.kind==='habit'))
 return <section className="panel habits"><div className="between panelHead"><h2><Activity/>Daily habits</h2><div className="inline"><Reorder name="habits" scope="habits" rows={list}/><button className="icon soft" aria-label="Add habit" onClick={()=>add('habit')}><Plus/></button></div></div>
 {list.length?list.map(v=>{
 const Icon=trackers[v.tag as keyof typeof trackers]||Sun
 const id=v.id+':'+today,checked=items.some(i=>i.id===id)
 const count=streaks(habitDates(items,v,trackingStart(profile,today,v),today),today).current
 return <div key={v.id} className={'habit '+(checked?'done':'')}><button onClick={()=>open(v)} className="grow"><Icon className={v.tag} size={19}/><strong>{v.title}</strong>
 </button>
 <button className="habitHistory" aria-label={'Streak history for '+v.title} title="Streak history" onClick={()=>open({kind:'history',id:v.id})}>
   <Flame size={17} fill={count?'currentColor':'none'}/>{count}
 </button>
 <CheckButton checked={checked} label={'Log '+v.title} onClick={()=>checked?remove(id):save({id,title:v.title,kind:'tick',date:today,link:v.id})}/></div>
 }):<button className="textBtn" onClick={()=>add('habit')}>Create a habit</button>}</section>
}
export default function Dashboard({owner}:{owner:string}){
 const {profile,open,today,save,notify}=useApp()
 const [editing,customize]=useState(false)
 const h=new Date().getHours()
 return <>
 <section className="hero">
 <div className="heroDate"><CalendarDays size={16}/>{fmt(today,'EEEE, d MMMM yyyy')}</div>
 <h1>Good {h<12?'morning':h<18?'afternoon':'evening'}, {profile.title}<em>.</em></h1>
 <div className="inline"><PlusButton onClick={()=>open('quick')}>Quick add</PlusButton>
 <button className="waterFast" aria-label="Quick log 250 ml of water" onClick={()=>{save({kind:'tick',tag:'Water',date:today,id:crypto.randomUUID(),title:'250'});notify('250 ml of water logged')}}><Droplets size={17}/>+250 ml</button>
 <button className="widgetSettings" onClick={()=>customize(true)} aria-label="Edit dashboard widgets"><PanelsTopLeft size={17}/><span>Widgets</span></button></div>
 </section>
 <Board owner={owner} agenda={<Agenda/>} streak={<Streak/>} habits={<Habits/>} customize={()=>customize(true)}/>
 {editing&&<WidgetSettings close={()=>customize(false)}/>}
 </>
}
