import {createHmac, createHash, randomBytes, timingSafeEqual} from 'node:crypto'
import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'

export const sessionCookie='tempo_session'
export const sessionLifetime=60*60*24*30

function accessKey(){
  const key=process.env.TEMPO_ACCESS_KEY
  return key&&key.length>=32?key:undefined
}
export function accessKeyConfigured(){return Boolean(accessKey())}
export function verifyKey(candidate:string){
  const key=accessKey()
  if(!key||candidate.length>512)return false
  const digest=(value:string)=>createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(key),digest(candidate))
}
function sign(payload:string){
  const key=accessKey()
  return key?createHmac('sha256',key).update('tempo-session-v1:'+payload).digest('base64url'):''
}
export function createPlannerSession(){
  if(!accessKeyConfigured())throw Error('Planner access key is not configured')
  const payload=Math.floor(Date.now()/1000+sessionLifetime)+'.'+randomBytes(16).toString('hex')
  return payload+'.'+sign(payload)
}
export async function getPlannerUser(){
  if(!accessKeyConfigured())return null
  const token=(await cookies()).get(sessionCookie)?.value||''
  const parts=token.split('.')
  if(parts.length!==3||!/^\d+$/.test(parts[0])||!(/^[0-9a-f]{32}$/).test(parts[1]))return null
  const signature=sign(parts[0]+'.'+parts[1])
  const expire=Number(parts[0])
  if(!signature||!Number.isSafeInteger(expire)||expire<=Date.now()/1000||parts[2].length!==signature.length)return null
  if(!timingSafeEqual(Buffer.from(parts[2],'ascii'),Buffer.from(signature,'ascii')))return null
  return {userId:'tempo-owner',fullName:process.env.TEMPO_DISPLAY_NAME||'Dhruv'}
}
export async function requirePlannerUser(){
  const user=await getPlannerUser()
  if(user)return user
  redirect('/login')
}

