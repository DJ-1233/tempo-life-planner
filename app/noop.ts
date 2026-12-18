import {unzipSync,strFromU8} from 'fflate'
import {isValid,parseISO} from 'date-fns'

export type Reading={steps?:number,sleep?:number,recovery?:number,strain?:number,hr?:number,hrv?:number,windows?:number}
export type History=Record<string,Reading>
export const metricNames:Record<keyof Reading,string>={steps:'Steps',sleep:'Sleep',recovery:'Recovery',strain:'Day strain',hr:'Resting HR',hrv:'HRV',windows:'Intervals'}
export const valueText=(k:keyof Reading,n:number)=>k==='sleep'?Math.floor(n/60)+'h '+n%60+'m':n.toLocaleString('en-GB',{maximumFractionDigits:1})+({steps:'',sleep:'',recovery:'%',strain:' / 21',hr:' bpm',hrv:' ms',windows:' × 15 min'})[k]
function validDate(s:string){return /^\d{4}-\d\d-\d\d$/.test(s)&&isValid(parseISO(s))}
function cells(line:string){return line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(s=>s.trim().replace(/^"|"$/g,''))}
export function parseFile(name:string,raw:string,days:History){
 function put(date:string,k:keyof Reading,v:unknown,max=300000){
  if(!validDate(date)||v==null||!String(v).trim()||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>max)return
  const entry=days[date]??={}
  entry[k]=['steps','sleep'].includes(k)?Math.round(Number(v)):Number(v)
 }
 if(/\.json$/i.test(name)){
  const data=JSON.parse(raw)
  if(Array.isArray(data))for(const row of data)if(['steps','step_count','daily_steps','steps_count'].includes(row?.key))put(row.day,'steps',row.value)
  return
 }
 const lines=raw.trim().split(/\r?\n/)
 const headers=cells(lines[0]).map(s=>s.toLowerCase())
 if(headers.includes('cycle start time')){
  for(const l of lines.slice(1)){
   if(l.length>8192)continue
   const row=cells(l),read=(col:string)=>row[headers.indexOf(col)]
   const date=read('cycle start time')?.slice(0,10)
   put(date,'recovery',read('recovery score %'),100)
   put(date,'sleep',read('asleep duration (min)'),1440)
   put(date,'strain',read('day strain'),21)
   put(date,'hr',read('resting heart rate (bpm)'),300)
   put(date,'hrv',read('heart rate variability (ms)'),2000)
   put(date,'steps',read('steps'))
  }
 }else{
  const groups=new Map<string,Map<string,number>>()
  for(const l of lines){
   const m=l.trim().match(/^[\d.]*,[\d.]*,(\d+),(\d{4}-\d\d-\d\d) ([01]\d|2[0-3]):([0-5]\d)$/)
   if(!m||!validDate(m[2]))continue
   if(!groups.has(m[2]))groups.set(m[2],new Map())
   groups.get(m[2])!.set(m[3]+m[4],Number(m[1]))
  }
  for(const [d,values] of groups){
   put(d,'steps',Array.from(values.values()).reduce((a,b)=>a+b,0))
   if(days[d]?.steps!=null)put(d,'windows',values.size)
  }
 }
}
export async function readNoop(file:File){
 const days:History={}
 if(file.size>32*1024*1024)throw Error('Choose physiological_cycles.csv from the unzipped export instead.')
 if(/\.zip$/i.test(file.name)){
  let remaining=32*1024*1024
  const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:e=>/(^|\/)(physiological_cycles\.csv|noop_metric_series\.json|noop_sync\.txt)$/i.test(e.name)&&(remaining-=e.originalSize)>=0})
  for(const [name,bytes] of Object.entries(files))parseFile(name,strFromU8(bytes),days)
 }else parseFile(file.name,await file.text(),days)
 const dates=Object.keys(days).sort().slice(-90)
 if(!dates.length)throw Error('No supported daily readings found. Try the NOOP CSV export ZIP or noop_sync.txt with step counts.')
 return Object.fromEntries(dates.map(d=>[d,days[d]])) as History
}

