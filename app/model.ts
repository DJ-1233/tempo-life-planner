import {addDays,format,parseISO,startOfWeek,differenceInCalendarDays,getDaysInMonth} from 'date-fns'
export type Kind='task'|'event'|'birthday'|'school'|'workout'|'session'|'plan'|'note'|'habit'|'tick'|'config'|'weight'
export type ExerciseSet = {kg:string, reps:string, seconds?:string}
export type Lift = {name:string, timed?:boolean, sets:ExerciseSet[]}

export function setLogged(lift:Lift, set:ExerciseSet) {
  return lift.timed ? Number(set.seconds) > 0 : Number(set.reps) > 0
}
export function loggedSession(item:Item) {
  return item.kind === 'session' && item.exercises?.some(lift=>lift.sets.some(set=>setLogged(lift,set)))
}
export type Item={order?:string[],id:string,kind:Kind,title:string,date?:string,time?:string,details?:string,subject?:string,tag?:string,completed?:string,pinned?:boolean,clear?:boolean,repeat?:'Daily'|'Weekly'|'Yearly'|'Once'|'OneDay',exercises?:Lift[],steps?:{id:string,title:string}[],updated?:number,link?:string}
export function expiredPlan(item:Item, today:string) {
  return item.kind==='plan' && item.repeat==='OneDay' && !!item.date && item.date<today
}

export const uid=()=>crypto.randomUUID()
export const iso=(d:Date)=>format(d,'yyyy-MM-dd')
export const now=()=>iso(new Date())
export const fmt=(s:string,f='EEE, d MMM')=>format(parseISO(s),f)
export const move=(s:string,n:number)=>iso(addDays(parseISO(s),n))
export const range=(n:number)=>Array.from({length:n},(_,i)=>i)
export const week=(s:string)=>range(7).map(i=>iso(addDays(startOfWeek(parseISO(s),{weekStartsOn:1}),i)))
export const isAgenda=(v:Item)=>['event','task','birthday','school','session'].includes(v.kind)
export const sortTime=(a:Item,b:Item)=>((a.time||'00:00').localeCompare(b.time||'00:00'))
export const sortDate=(a:Item,b:Item)=>(a.date||'').localeCompare(b.date||'')||sortTime(a,b)
export const newest=(a:Item,b:Item)=>(b.updated||0)-(a.updated||0)
export function occurs(v:Item,d:string){
 if(!v.date||d<v.date)return false
 if(d===v.date||v.repeat==='Daily')return true
 if(v.repeat==='Weekly')return differenceInCalendarDays(parseISO(d),parseISO(v.date))%7===0
 if(v.kind==='birthday'||v.repeat==='Yearly')return v.date.slice(5)===d.slice(5)||(v.date.endsWith('02-29')&&d.endsWith('02-28')&&getDaysInMonth(parseISO(d))===28)
 return false
}
export function trackingStart(profile:Item,today:string,habit?:Item){
 const first=profile.date||today
 const created=habit?.date&&habit.date>first?habit.date:first
 return created>today?today:created
}

// Only a deliberate correction in history can count before tracking started.
export function habitDates(items:Item[],habit:Item,start:string,today:string){
 const days=new Set<string>()
 for(const item of items){
   if(item.kind!=='tick'||item.link!==habit.id||!item.date||item.date>today)continue
   if(item.date>=start||item.tag==='backfill')days.add(item.date)
 }
 return days
}

export function activeDays(items:Item[],start:string,today:string){
 const automatic=new Set<string>()
 const direct=new Set<string>()
 const exclusions=new Set<string>()
 const habitStarts=new Map(items.filter(v=>v.kind==='habit').map(v=>[v.id,v.date||start]))
 for(const item of items){
   if(item.completed&&item.completed>=start&&item.completed<=today)automatic.add(item.completed)
   const date=item.date
   if(!date||date>today)continue
   if(item.id==='checkin:'+date){
     if(item.kind==='config'&&item.tag==='excluded')exclusions.add(date)
     else if(item.kind==='tick'&&(date>=start||item.tag==='backfill'))direct.add(date)
     continue
   }
   const created=item.link?habitStarts.get(item.link):undefined
   const backfilled=item.kind==='tick'&&item.tag==='backfill'
   if(!backfilled&&(date<start||(created&&date<created)))continue
   if(loggedSession(item)||item.kind==='tick'||item.kind==='weight')automatic.add(date)
 }
 const days=new Set([...automatic,...direct])
 for(const date of exclusions)days.delete(date)
 return {days,automatic,exclusions}
}

export function streaks(days:Set<string>,today:string){
 let current=0,best=0,n=0,last=''
 for(const d of Array.from(days).filter(d=>d<=today).sort()){
  n=last&&move(last,1)===d?n+1:1
  best=Math.max(best,n); last=d
 }
 if(last===today||last===move(today,-1))current=n
 return {current,best}
}
export function starters(date:string):Item[]{
 return [
 {kind:'school',title:'Revise maths notes',subject:'Maths',tag:'Homework',date,time:'16:00',id:'example1'},
 {kind:'event',title:'Upper body workout',date,time:'17:30',tag:'Gym',id:'example2'},
 {kind:'event',title:'Cricket practice',date,time:'19:00',tag:'Sport',id:'example3'},
 {kind:'task',title:'Pack bag for tomorrow',date,time:'21:00',id:'example4'}
 ]
}
export const habits:Item[]=[

 {id:'move',kind:'habit',title:'Move for 30 minutes',tag:'Activity'},
 {id:'read',kind:'habit',title:'Read for 15 minutes',tag:'Reading'},
 {id:'sleep',kind:'habit',title:'Sleep 8 hours',tag:'Sleep'}
]
export const fresh=(kind:Kind,date=now()):Item=>({id:uid(),title:'',kind,date})
