import {getPlannerUser, accessKeyConfigured} from '../chatgpt-auth'
import {redirect} from 'next/navigation'

export const dynamic='force-dynamic'
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
  if(await getPlannerUser()) redirect('/')
  const {error}=await searchParams
  const ready=accessKeyConfigured()
  return <main className="loading">
    <section className="panel stack" style={{width:'min(440px, 92vw)'}}>
      <span className="brand" style={{color:'var(--accent)'}}>Tempo</span>
      <h1>Sign in</h1>
      {ready?<form className="stack" method="post" action="/api/login">
        <label>Planner access key<input required autoFocus type="password" name="key" autoComplete="current-password" maxLength={512}/></label>
        {error&&<p className="danger">That access key did not match. Try again.</p>}
        <button type="submit" className="primary">Open planner</button>
      </form>:<p>Set TEMPO_ACCESS_KEY in the Vercel project environment to activate this private planner.</p>}
    </section>
  </main>
}

