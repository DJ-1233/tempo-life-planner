import {NextRequest,NextResponse} from 'next/server'
import {createPlannerSession,verifyKey,sessionCookie,sessionLifetime} from '../../chatgpt-auth'
export async function POST(request:NextRequest){
  const origin=request.headers.get('origin')
  const source=origin?URL.parse(origin):null
  const host=request.headers.get('host')
  if(!source||source.host!==host||request.headers.get('sec-fetch-site')==='cross-site')return new Response('Forbidden',{status:403})
  const form=await request.formData().catch(()=>null)
  const key=form?.get('key')
  if(typeof key!=='string'||!verifyKey(key)){
    return NextResponse.redirect(new URL('/login?error=1',source),303)
  }
  const response=NextResponse.redirect(new URL('/',source),303)
  response.cookies.set(sessionCookie,createPlannerSession(),{
    httpOnly:true,secure:source.protocol==='https:',sameSite:'lax',path:'/',maxAge:sessionLifetime
  })
  return response
}


