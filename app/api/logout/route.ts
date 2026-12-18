import {NextRequest,NextResponse} from 'next/server'
import {sessionCookie} from '../../chatgpt-auth'
export async function POST(request:NextRequest){
  const origin=request.headers.get('origin')
  const source=origin?URL.parse(origin):null
  if(!source||source.host!==request.headers.get('host')||request.headers.get('sec-fetch-site')==='cross-site')return new Response('Forbidden',{status:403})
  const response=NextResponse.redirect(new URL('/login',source),303)
  response.cookies.delete(sessionCookie)
  return response
}


