import {NextRequest,NextResponse} from 'next/server'
import {createPlannerSession,verifyKey,sessionCookie,sessionLifetime} from '../../chatgpt-auth'
export async function POST(request:NextRequest){
  const origin=request.headers.get('origin')
  if(origin!==request.nextUrl.origin)return new Response('Forbidden',{status:403})
  const form=await request.formData().catch(()=>null)
  const key=form?.get('key')
  if(typeof key!=='string'||!verifyKey(key)){
    return NextResponse.redirect(new URL('/login?error=1',request.url),303)
  }
  const response=NextResponse.redirect(new URL('/',request.url),303)
  response.cookies.set(sessionCookie,createPlannerSession(),{
    httpOnly:true,secure:request.nextUrl.protocol==='https:',sameSite:'lax',path:'/',maxAge:sessionLifetime
  })
  return response
}

