import {useLayoutEffect, useRef, useState, type ReactNode} from 'react'
import {CalendarDays,Dumbbell,GraduationCap,ListChecks,NotebookPen,Plus} from 'lucide-react'
import {Item,fmt,loggedSession,move,range,sortDate,sortTime,isAgenda,occurs} from './model'
import {Dialog,useApp,isDone} from './ui'
import {ordered,SortRows} from './ordering'
import {Checklist} from './organise'
import {Water,Fitness} from './fitness'

const defaults=['streak','water','habits','fitness']
const names:Record<string,string>={
  streak:'Daily streak',water:'Water',habits:'Daily habits',fitness:'Fitness goals',
  deadlines:'School deadlines',upcoming:'Coming up',gym:'Last workout'
}

function useWidgets(){
  const {items}=useApp()
  const plans=ordered(items,'plans',items.filter(item=>item.kind==='plan'&&item.steps?.length))
  const notes=ordered(items,'notes',items.filter(item=>item.kind==='note'))
  const options=[
    ...plans.map(plan=>({id:plan.id,title:plan.title,detail:'Checklist'})),
    ...Object.entries(names).map(([id,title])=>({id,title,detail:''})),
    ...notes.map(note=>({id:note.id,title:note.title||note.details?.slice(0,40)||'Untitled',detail:'Note'}))
  ]
  const saved=items.find(item=>item.id==='dashboard-widgets')?.order||defaults
  const visible=saved.filter(id=>options.some(option=>option.id===id))
  return {options,visible}
}

export function WidgetSettings({close}:{close:()=>void}){
  const {options,visible}=useWidgets()
  const {save}=useApp()
  const [draft,set]=useState(visible)
  const selected=draft.filter(id=>options.some(option=>option.id===id))
  const available=options.filter(option=>!selected.includes(option.id))
  function apply(){
    save({kind:'config',id:'dashboard-widgets',title:'Dashboard widgets',order:selected})
    close()
  }
  return <Dialog title="Dashboard widgets" close={close}>
    <p className="widgetHint">Your agenda stays first. Other widgets fill the shorter column in the order you choose.</p>
    <SortRows rows={selected.map(id=>options.find(option=>option.id===id)!)} change={set}
      remove={id=>set(draft.filter(key=>key!==id))}/>
    {available.length>0&&<h3 className="widgetSubhead">Add to dashboard</h3>}
    {available.map(({id,title,detail})=><button key={id} className="listButton widgetOption" onClick={()=>set([...draft,id])}>
      {detail==='Checklist'?<ListChecks/>:detail==='Note'?<NotebookPen/>:null}
      <span className="grow">{title}{detail&&<small>{detail}</small>}</span><Plus/>
    </button>)}
    {!options.some(option=>option.detail==='Checklist')&&<p className="widgetHint">Add steps to a plan to make its checklist available here.</p>}
    <div className="between sortFooter">
      <button className="quiet" onClick={()=>set(defaults)}>Reset layout</button>
      <button className="primary" onClick={apply}>Save layout</button>
    </div>
  </Dialog>
}

function EventWidget({school}:{school:boolean}){
  const {today,items,open,go}=useApp()
  const entries=school?
    items.filter(item=>item.kind==='school'&&!item.completed).sort(sortDate)
      .map(item=>({item,date:item.date!})):
    range(14).flatMap(offset=>{
      const date=move(today,offset+1)
      return items.filter(item=>isAgenda(item)&&occurs(item,date)&&!isDone(item,date,items))
        .sort(sortTime).map(item=>({item,date}))
    })
  return <section className="panel compactWidget">
    <button className="widgetTitle" onClick={()=>go(school?'School':'Calendar')}>
      {school?<GraduationCap/>:<CalendarDays/>}{school?'School deadlines':'Coming up'}
    </button>
    {entries.slice(0,4).map(({item,date})=><button className="listButton" key={item.id+date} onClick={()=>open(item)}>
      <span className="grow">{item.title}<small>{school?item.subject:item.time||'All day'}</small></span>
      <small className={date<today?'late':''}>{date===today?'Today':fmt(date,'d MMM')}</small>
    </button>)}
    {!entries.length&&<p>{school?'No open schoolwork.':'Nothing scheduled in the next two weeks.'}</p>}
  </section>
}

function WorkoutWidget(){
  const {items,open,add}=useApp()
  const latest=items.filter(loggedSession).sort((a,b)=>sortDate(b,a)||(b.updated||0)-(a.updated||0))[0]
  return <section className="panel compactWidget">
    <h2><Dumbbell/>Last workout</h2>
    {latest?<button className="listButton" onClick={()=>open(latest)}>
      <span className="grow">{latest.title}<small>{latest.exercises?.map(lift=>lift.name).join(' · ')}</small></span>
      <small>{fmt(latest.date!,'d MMM')}</small>
    </button>:<button className="textBtn" onClick={()=>add('session')}>Log a workout</button>}
  </section>
}

function NoteWidget({note}:{note:Item}){
  const {open}=useApp()
  return <button className="panel compactWidget widgetNote" onClick={()=>open(note)}>
    <h2><NotebookPen/>{note.title||'Untitled note'}</h2><p className="pre">{note.details}</p>
  </button>
}

// Keep each card mounted when it changes columns, including open forms inside it.
function useColumns(){
  const board=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const root=board.current!
    const cards=Array.from(root.children) as HTMLElement[]
    function layout(){
      if(!root.clientWidth)return
      const single=window.matchMedia('(max-width:790px)').matches
      const heights=[1,1]
      const gap=parseFloat(getComputedStyle(root).columnGap)||0
      for(const card of cards){
        if(single){
          card.style.gridArea=''
          continue
        }
        const column=heights[0]<=heights[1]?0:1
        card.style.gridColumn=String(column+1)
        const height=Math.ceil(card.firstElementChild!.getBoundingClientRect().height)
        card.style.gridRow=heights[column]+' / span '+Math.max(height,1)
        heights[column]+=height+gap
      }
    }
    layout()
    let frame=0
    function requestLayout(){
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(layout)
    }
    const observer=new ResizeObserver(requestLayout)
    for(const card of cards)observer.observe(card.firstElementChild!)
    window.addEventListener('resize',requestLayout)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',requestLayout)
      cancelAnimationFrame(frame)
    }
  })
  return board
}
type BoardProps={owner:string,agenda:ReactNode,streak:ReactNode,habits:ReactNode,customize:()=>void}

export function Board({owner,agenda,streak,habits,customize}:BoardProps){
  const {visible}=useWidgets()
  const {items,today}=useApp()
  const board=useColumns()
  const widgets:Record<string,ReactNode>={
    streak,habits,water:<Water/>,fitness:<Fitness owner={owner}/>,
    deadlines:<EventWidget school/>,upcoming:<EventWidget school={false}/>,gym:<WorkoutWidget/>
  }
  function renderCard(id:string){
    if(widgets[id])return widgets[id]
    const item=items.find(item=>item.id===id)!
    return item.kind==='plan'?<Checklist plan={item} date={today} compact/>:<NoteWidget note={item}/>
  }
  return <div className="board" ref={board}>
    <div className="boardCell">{agenda}</div>
    {visible.map(id=><div key={id} className="boardCell">{renderCard(id)}</div>)}
    <div className="boardCell">
      <button className="addWidget" onClick={customize}><Plus size={18}/>Add widget</button>
    </div>
  </div>
}
