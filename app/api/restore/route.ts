import {randomUUID} from 'node:crypto'
import {z} from 'zod'
import {getPlannerUser} from '../../chatgpt-auth'
import {itemSchema} from '@/db/validation'
import {restoreRecords,type Row} from '@/db/blob'
import {habits,starters} from '@/app/model'

export const runtime='nodejs'
const send=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})

export async function POST(request:Request){
  if(!await getPlannerUser())return send(null,401)
  if(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('content-type')!=='application/json')return send(null,403)
  const input=z.array(itemSchema).max(20000).safeParse(await request.json().catch(()=>null))
  if(!input.success)return send({error:'Invalid Tempo backup.'},400)
  const entries=input.data
  const profile=entries.find(item=>item.id==='profile'&&item.kind==='config'&&item.date)
  const ids=new Set(entries.map(item=>item.id))
  if(!profile||ids.size!==entries.length||entries.some(item=>item.repeat==='OneDay'&&(item.kind!=='plan'||!item.date)))return send({error:'Invalid Tempo backup.'},400)
  const rows:Row[]=entries.map(data=>({id:data.id,rev:randomUUID(),data}))
  // Existing exports contain visible default items. Missing ones were deleted.
  for(const item of [...habits,...(profile.clear?[]:starters(profile.date!))]){
    if(!ids.has(item.id))rows.push({id:item.id,rev:randomUUID(),data:null})
  }
  if(!await restoreRecords(rows))return send({error:'Import is available for an empty planner. Existing entries are protected.'},409)
  return send({count:entries.length})
}

