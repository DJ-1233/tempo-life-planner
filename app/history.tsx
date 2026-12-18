import {useState} from 'react'
import {addMonths,differenceInCalendarMonths,getDaysInMonth,parseISO} from 'date-fns'
import {Check,ChevronLeft,ChevronRight,Flame,Trophy} from 'lucide-react'
import {activeDays,fmt,habitDates,iso,move,range,streaks,trackingStart,week} from './model'
import {ordered} from './ordering'
import {Dialog,useApp} from './ui'

function monthStart(day:string){
  return day.slice(0,7)+'-01'
}

export function StreakDialog({initialHabit=''}:{initialHabit?:string}){
  const {items,today,profile,open,save,remove}=useApp()
  const habits=ordered(items,'habits',items.filter(item=>item.kind==='habit'))
  const [habitId,selectHabit]=useState(initialHabit)
  const [picked,pick]=useState<string|null>(null)
  const habit=habits.find(item=>item.id===habitId)
  const start=trackingStart(profile,today,habit)
  const overall=activeDays(items,trackingStart(profile,today),today)
  const days=habit?habitDates(items,habit,start,today):overall.days
  const {current,best}=streaks(days,today)
  const history=Array.from(days).sort()
  const selected=picked&&picked<today?picked:today
  const checked=days.has(selected)
  const month=monthStart(selected)
  const first=monthStart([start,history[0]||today,selected].sort()[0])
  const latest=monthStart(today)
  const firstDay=parseISO(month)
  const numMonths=differenceInCalendarMonths(parseISO(latest),parseISO(first))+1
  const offset=week(month).indexOf(month)
  const dates=range(getDaysInMonth(firstDay)).map(index=>move(month,index))
  const done=dates.filter(day=>days.has(day)&&day<=today).length

  function navigate(to:string){
    if(to===latest)pick(null)
    else pick(to===monthStart(start)?start:to)
  }
  function status(day:string){
    if(day>today)return 'Upcoming'
    if(days.has(day))return habit?'Completed':'Active'
    if(!habit&&overall.exclusions.has(day))return 'Inactive'
    if(day<start)return 'Before tracking'
    if(day===today)return 'Still open'
    return habit?'Missed':'Inactive'
  }

  function changeDay(){
    if(selected>today)return
    if(habit){
      const id=habit.id+':'+selected
      if(checked)remove(id)
      else save({id,kind:'tick',title:habit.title,date:selected,link:habit.id,tag:'backfill'})
      return
    }
    const id='checkin:'+selected
    // A date override changes only streak credit. Keep the underlying activity intact.
    if(overall.automatic.has(selected)){
      if(checked)save({id,kind:'config',title:'Streak correction',date:selected,tag:'excluded'})
      else remove(id)
    }else if(checked)remove(id)
    else save({id,kind:'tick',title:'Check-in',date:selected,tag:'backfill'})
  }

  return <Dialog title="Streak history" close={()=>open(null)}>
    <div className="history">
      <select aria-label="History for" value={habitId} onChange={event=>{
        selectHabit(event.target.value)
        pick(null)
      }}>
        <option value="">Overall daily streak</option>
        {habits.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      <div className="streakStats">
        <div><Flame fill="currentColor"/><strong>{current}</strong><small>Current streak</small></div>
        <div><Trophy/><strong>{best}</strong><small>Best streak</small></div>
        <div><Check/><strong>{history.length}</strong><small>Total days</small></div>
      </div>
      <div className="between monthNav">
        <button className="icon" aria-label="Previous month" disabled={month<='0001-01-01'}
          onClick={()=>navigate(iso(addMonths(firstDay,-1)))}><ChevronLeft/></button>
        <select aria-label="History month" value={month} onChange={e=>navigate(e.target.value)}>
          {range(numMonths).map(i=>{
            const day=iso(addMonths(parseISO(latest),-i))
            return <option key={day} value={day}>{fmt(day,'MMMM yyyy')}</option>
          })}
        </select>
        <button className="icon" aria-label="Next month" disabled={month>=latest}
          onClick={()=>navigate(iso(addMonths(firstDay,1)))}><ChevronRight/></button>
      </div>
      <div className="historyGrid">
        {week(month).map(day=><small key={day}>{fmt(day,'EEE')}</small>)}
        {dates.map((day,i)=>{
          const logged=days.has(day)&&day<=today
          const available=day<=today
          const weekday=(i+offset)%7
          const left=logged&&weekday>0&&i>0&&days.has(dates[i-1])
          const right=logged&&weekday<6&&days.has(dates[i+1])&&day<today
          const classes=['historyDate',logged?'logged':'',left?'connectedLeft':'',right?'connectedRight':'',
            day===today?'today':'',day<start&&!logged?'untracked':'',
            day>=start&&!logged&&day<today?'missed':''].join(' ')
          const label=fmt(day,'d MMMM yyyy')+' · '+status(day)
          return <button key={day} className={classes} style={i===0?{gridColumnStart:offset+1}:undefined}
            disabled={!available} aria-label={label} title={label} aria-pressed={day===selected}
            onClick={()=>pick(day===today?null:day)}>
            <span>{i+1}{logged&&<Check size={10} strokeWidth={3}/>}</span>
          </button>
        })}
      </div>
      <div className="historyKey">
        <small><i/>{habit?'Completed':'Active'}</small>
        <small><i/>{habit?'Missed':'Inactive'}</small>
        <small><i/>Today</small>
      </div>
      <div className="between dayInfo">
        <span aria-live="polite">{fmt(selected,'d MMM')} · {status(selected)}</span>
        <button className={checked?'secondary':'primary'} onClick={changeDay}>
          {habit?(checked?'Undo completion':'Mark complete'):(checked?'Remove check-in':'Check in')}
        </button>
      </div>
      <div className="between historyFoot">
        <small>{done} {done===1?'day':'days'} in {fmt(month,'MMMM')} · {history.length?'Select a day to edit':'Select a day to log'}</small>
        {selected!==today&&<button className="textBtn" onClick={()=>pick(null)}>Today</button>}
      </div>
      {!habit&&overall.automatic.has(selected)&&<small>Changing this check-in keeps your activity logs.</small>}
      {habit&&overall.exclusions.has(selected)&&<small>You’ve marked this date inactive in your overall streak. You can check in there separately.</small>}
    </div>
  </Dialog>
}
