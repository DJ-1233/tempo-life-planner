import {getPlannerUser} from '../../chatgpt-auth'
import {readRecords,changeRecord} from '@/db/blob'
import {changeSchema} from '@/db/validation'

export const dynamic='force-dynamic'
export const runtime='nodejs'
const send=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function GET(){
  const user=await getPlannerUser()
  if(!user)return send(null,401)
  return send({owner:user.userId,rows:(await readRecords()).rows})
}
export async function POST(req:Request){
  const user=await getPlannerUser()
  if(!user)return send(null,401)
  if(req.headers.get('content-type')!=='application/json'||req.headers.get('sec-fetch-site')==='cross-site')return send(null,403)
  const input=changeSchema.safeParse(await req.json().catch(()=>null))
  if(!input.success)return send(null,400)
  const {id,base,rev,data,owner}=input.data
  if(user.userId!==owner||data&&data.id!==id)return send(null,403)
  if(data?.repeat==='OneDay'&&(data.kind!=='plan'||!data.date))return send(null,400)
  if(data&&new TextEncoder().encode(JSON.stringify(data)).length>400000)return send(null,413)
  const result=await changeRecord({id,rev,data:data??null},base)
  return send(result.body,result.status)
}

