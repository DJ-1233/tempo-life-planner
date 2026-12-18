import {useState} from 'react'
import {Activity,ChartNoAxesColumn,Dumbbell,History,Plus,Scale,Trash2,X,ChevronRight,Timer} from 'lucide-react'
import {Item,Lift,fmt,fresh,newest,sortDate,loggedSession,setLogged} from './model'
import {Actions,Dialog,Empty,Glyph,Heading,PlusButton,Tabs,useApp} from './ui'
import {ArrangeButton,ordered,Reorder} from './ordering'

const blank=():Lift=>({name:'',sets:[{kg:'',reps:''}]})

function summary(workout:Item){
 const lifts=workout.exercises||[]
 let count=0, pending=0, reps=0, seconds=0
 for(const lift of lifts){
   for(const set of lift.sets){
     if(!setLogged(lift,set)){pending++;continue}
     count++
     reps+=Number(set.reps)
     if(lift.timed)seconds+=Number(set.seconds)
   }
 }
 const totals=[count+(count===1?' set':' sets')]
 if(reps)totals.push(reps+' reps')
 if(seconds)totals.push(seconds+' s')
 if(pending)totals.push(pending+' pending')
 return totals.join(' · ')
}

function display(lift:Lift){
 return lift.sets.map(set=>{
   if(lift.timed){
     if(!set.seconds)return 'Pending'
     return set.seconds+' s'+(set.reps?' × '+set.reps:'')
   }
   const weight=Number(set.kg)?set.kg+' kg':'BW'
   return weight+' × '+(set.reps||'—')
 }).join('  ·  ')
}

function ExerciseProgress({sessions}:{sessions:Item[]}){
 const {open}=useApp()
 const [choice,select]=useState('')
 const entries=sessions.flatMap(workout=>workout.exercises!.map(lift=>({
   workout,lift,key:(lift.timed?'time:':'weight:')+lift.name,
   sets:lift.sets.filter(set=>setLogged(lift,set))
 }))).filter(entry=>entry.sets.length)
 if(!entries.length)return <Empty icon={Activity} title="Log a set to see progress"/>
 const options=new Map(entries.map(({key,lift})=>[key,lift.name+(lift.timed?' (s)':'')]))
 const current=options.has(choice)?choice:entries[0].key
 const matching=entries.filter(entry=>entry.key===current)
 const timed=matching[0].lift.timed
 const bodyweight=!timed&&matching.every(entry=>entry.sets.every(set=>!Number(set.kg)))
 const unit=timed?'s':bodyweight?'reps':'kg'
 const scores=matching.map(({sets})=>Math.max(...sets.map(set=>Number(timed?set.seconds:bodyweight?set.reps:set.kg))))
 const max=Math.max(...scores)
 return <>
   <select value={current} aria-label="Exercise" onChange={e=>select(e.target.value)}>
     {Array.from(options,([key,title])=><option key={key} value={key}>{title}</option>)}
   </select>
   <small>{timed?'Longest set':bodyweight?'Most reps in a set':'Heaviest set'} per workout</small>
   {matching.map(({workout,lift,sets},i)=><button className="result" key={workout.id+':'+i} onClick={()=>open(workout)}>
     <span className="between">{fmt(workout.date!,'d MMM yy')}<b>{scores[i]} {unit}</b></span>
     <div className="track"><i style={{width:100*scores[i]/max+'%'}}/></div>
     <small>{display({...lift,sets})}</small>
   </button>)}
 </>
}

export function Gym(){
 const {items,open,add}=useApp()
 const [tab,set]=useState('Plans')
 const plans=ordered(items,'workouts',items.filter(v=>v.kind==='workout').sort(newest))
 const sessions=items.filter(v=>v.kind==='session').sort((a,b)=>sortDate(b,a)||newest(a,b))
 const weights=items.filter(v=>v.kind==='weight').sort((a,b)=>sortDate(b,a)||newest(a,b))
 const logged=sessions.filter(loggedSession)
 const pending=sessions.length-logged.length
 const status=logged.length+' workouts logged'+(pending?' · '+pending+' pending':logged.length?' · Last trained '+fmt(logged[0].date!,'d MMM'):'')
 const start=(v:Item)=>open({...fresh('session'),title:v.title,link:v.id,exercises:v.exercises,details:v.kind==='workout'?v.details:''})
 return <><Heading title="Gym" sub={status}><PlusButton onClick={()=>add('session')}>Log workout</PlusButton></Heading>
 <div className="between tools"><Tabs tabs={['Plans','History','Progress']} value={tab} set={set}/>
 <div className="inline">{tab==='Plans'&&<Reorder name="workout plans" scope="workouts" rows={plans}/>}
 <button className="secondary" onClick={()=>add('weight')}><Scale size={17}/>{weights.length?weights[0].title+' kg · ':''}Log weight</button></div></div>
 {tab==='Plans'?<div className="gridCards">{plans.map(v=><section className="panel workout" key={v.id}>
 <div className="between"><Glyph v={v}/><button onClick={()=>open(v)} className="quiet">Edit plan</button></div><h2>{v.title}</h2>
 {v.exercises!.map((x,i)=><div className="lift" key={i}><strong>{x.name}</strong><small>{display(x)}</small></div>)}
 <button className="secondary" onClick={()=>start(v)}><Dumbbell size={17}/>Log this workout</button>
 </section>)}<button className="newCard" onClick={()=>add('workout')}><Plus/>New workout plan</button></div>:
 tab==='History'?<section className="panel">
 {sessions.length?sessions.map(v=><div className="session" key={v.id}>
 <div className="between"><small>{fmt(v.date!,'EEEE, d MMM yyyy')}</small><button onClick={()=>open(v)} className="quiet">Edit log</button></div>
 <h2>{v.title}</h2><p>{summary(v)}</p>{v.exercises!.map((x,i)=><div className="lift" key={i}><strong>{x.name}</strong><small>{display(x)}</small></div>)}
 {v.details&&<p className="pre">{v.details}</p>}
 <button className="secondary" onClick={()=>start(v)}>Repeat workout</button></div>):<Empty icon={History} title="No workouts logged yet" text="Your saved sets and reps will appear here."/>}</section>:
 <div className="columns"><section className="panel stack"><h2><ChartNoAxesColumn/>Exercise progress</h2>
 <ExerciseProgress sessions={sessions}/></section>
 <section className="panel"><div className="between panelHead"><h2><Scale/>Body weight</h2><button className="icon" aria-label="Add weight" onClick={()=>add('weight')}><Plus/></button></div>
 {weights.length?weights.map(v=><button key={v.id} className="listButton" onClick={()=>open(v)}><span className="grow">{fmt(v.date!,'d MMM yyyy')}</span>{v.title} kg<ChevronRight/></button>):<Empty icon={Scale} title="No weigh-ins yet"/>}</section></div>}
 </>
}
export function GymForm({item}:{item:Item}){
 const {open,items,save,remove,today,notify}=useApp()
 const exists=items.some(v=>v.id===item.id),session=item.kind==='session',weight=item.kind==='weight'
 const [title,setTitle]=useState(item.title),[date,setDate]=useState(item.date||today),[details,note]=useState(item.details||'')
 const [exercises,set]=useState<Lift[]>(item.exercises||[blank()]),[link,choose]=useState(item.link||'')
 const plans=ordered(items,'workouts',items.filter(v=>v.kind==='workout').sort(newest))
 const update=(i:number,p:Partial<Lift>)=>set(exercises.map((x,j)=>i===j?{...x,...p}:x))
 const load=(id:string)=>{
 const v=plans.find(v=>v.id===id)
 choose(id);setTitle(v?.title||'');note(v?.details||'');set(v?.exercises||[blank()])
 }
 return <Dialog wide={!weight} title={weight?'Body weight':session?(exists?'Edit workout':'Log workout'):(exists?'Edit workout plan':'New workout plan')} close={()=>open(null)}>
 <form className="stack" onSubmit={e=>{e.preventDefault()
 if(!title.trim()||!weight&&exercises.some(x=>!x.name.trim()))return
 save({...item,title:title.trim(),date,details,link:link||undefined,exercises:weight?undefined:exercises.map(x=>({...x,name:x.name.trim()}))});open(null);notify(weight?'Weight saved in Progress':session?'Workout saved in History':'Workout plan saved')}}>
 {session&&!exists&&plans.length>0&&<label>Use a workout plan<select value={link} onChange={e=>load(e.target.value)}><option value="">Custom workout</option>{plans.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</select></label>}
 <div className={session||weight?'fields':''}>
 <label>{weight?'Weight (kg)':session?'Workout name':'Plan name'}<input type={weight?'number':'text'} min="0.1" step="0.01" max={weight?1000:undefined} required maxLength={120} placeholder={weight?'kg':'Upper body'} value={title} onChange={e=>setTitle(e.target.value)}/></label>
 {(session||weight)&&<label>Date<input required type="date" min="0001-01-01" max={today} value={date} onChange={e=>setDate(e.target.value)}/></label>}</div>
 {!weight&&<>
 <div className="between exerciseBar">
   <small>Choose kg or seconds for each exercise. Leave kg blank for bodyweight. You can fill in reps later.</small>
   <ArrangeButton name="exercises"
     rows={exercises.map((lift,i)=>({id:String(i),title:lift.name||'Exercise '+(i+1),detail:display(lift)}))}
     commit={ids=>set(ids.map(id=>exercises[Number(id)]))}/>
 </div>
 {exercises.map((x,i)=>{
   const field=x.timed?'seconds':'kg'
   return <div className="exercise" key={i}>
     <div className="inline">
       <input required maxLength={90} aria-label={'Exercise '+(i+1)} placeholder="Exercise name" list="moves" value={x.name} onChange={e=>update(i,{name:e.target.value})}/>
       {exercises.length>1&&<button type="button" className="icon" aria-label="Remove exercise" onClick={()=>set(exercises.filter((_,j)=>i!==j))}><Trash2/></button>}
     </div>
     <div className="between liftTools">
       <div className="unitToggle" role="group" aria-label={'Unit for exercise '+(i+1)}>
         <button type="button" aria-pressed={!x.timed} onClick={()=>update(i,{timed:false})}><Dumbbell size={16}/>kg</button>
         <button type="button" aria-pressed={!!x.timed} onClick={()=>update(i,{timed:true})}><Timer size={16}/>Time (s)</button>
       </div>
       <ArrangeButton name={'sets for '+(x.name||'exercise '+(i+1))}
         rows={x.sets.map((s,j)=>({id:String(j),title:'Set '+(j+1),detail:display({...x,sets:[s]})}))}
         commit={ids=>update(i,{sets:ids.map(id=>x.sets[Number(id)])})}/>
     </div>
     <div className="setRow"><small>Set</small><small>{x.timed?'Seconds':'kg'}</small><small>Reps</small></div>
     {x.sets.map((s,j)=><div className="setRow" key={j}>
       <span>{j+1}</span>
       {([field,'reps'] as const).map(k=><input type="number" key={k}
         aria-label={k+' for set '+(j+1)} inputMode={k==='reps'?'numeric':'decimal'}
         placeholder={k==='kg'?'0':'—'} min={k==='kg'?0:k==='seconds'?0.01:1}
         max={k==='seconds'?86400:9999} step={k==='reps'?1:0.01}
         value={s[k]??''} onChange={e=>update(i,{sets:x.sets.map((a,b)=>j===b?{...a,[k]:e.target.value}:a)})}/>)}
       <button type="button" className="icon" aria-label="Remove set" disabled={x.sets.length===1} onClick={()=>update(i,{sets:x.sets.filter((_,b)=>j!==b)})}><X/></button>
     </div>)}
     {x.sets.length<60&&<button className="textBtn" type="button" onClick={()=>update(i,{sets:[...x.sets,{...x.sets.at(-1)!}]})}><Plus size={16}/>Add set</button>}
   </div>
 })}
 <datalist id="moves">{Array.from(new Set(items.flatMap(v=>v.exercises?.map(x=>x.name)||[]))).map(n=><option key={n}>{n}</option>)}</datalist>
 {exercises.length<60&&<button type="button" className="secondary" onClick={()=>set([...exercises,blank()])}><Plus size={17}/>Add exercise</button>}
 <label>Notes<textarea rows={2} maxLength={10000} value={details} placeholder="Technique, rest times or how it felt" onChange={e=>note(e.target.value)}/></label></>}
 <Actions text={weight?'Save weight':session?'Save workout':'Save plan'} onDelete={exists?()=>{remove(item.id);open(null)}:undefined}/>
 </form></Dialog>
}
