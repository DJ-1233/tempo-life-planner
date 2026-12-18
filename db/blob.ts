import {BlobNotFoundError,get,put} from '@vercel/blob'
import type {Item} from '@/app/model'
const path='planner/records.json'
export type Row={id:string,rev:string,data:Item|null}
type Snapshot={etag:string|null,rows:Row[]}

export async function readRecords():Promise<Snapshot>{
  try{
    const result=await get(path,{access:'private',useCache:false})
    if(!result)return {etag:null,rows:[]}
    if(result.statusCode!==200)throw Error('Unexpected blob status')
    const rows=await new Response(result.stream).json() as Row[]
    if(!Array.isArray(rows))throw Error('Invalid planner snapshot')
    return {etag:result.blob.etag,rows}
  }catch(err){
    if(err instanceof BlobNotFoundError)return {etag:null,rows:[]}
    throw err
  }
}

async function write(snapshot:Snapshot,rows:Row[]){
  try{
    await put(path,JSON.stringify(rows),{
      access:'private',contentType:'application/json',addRandomSuffix:false,
      ...(snapshot.etag?{ifMatch:snapshot.etag}:{allowOverwrite:false})
    })
    return true
  }catch(error){
    // A concurrent writer can create or replace the blob. Retry only when
    // the stored version changed. Other failures must propagate.
    const current=await readRecords()
    if(current.etag!==snapshot.etag)return false
    throw error
  }
}

export async function changeRecord(next:Row,base:string){
  for(let attempt=0;attempt<8;attempt++){
    const snapshot=await readRecords()
    const previous=snapshot.rows.find(row=>row.id===next.id)
    if(previous?.rev===next.rev)return {status:200,body:{rev:next.rev}}
    if((previous?.rev||'')!==base)return {
      status:409,body:previous||{id:next.id,rev:'',data:null}
    }
    const updated=snapshot.rows.filter(row=>row.id!==next.id).concat(next)
    if(await write(snapshot,updated))return {status:200,body:{rev:next.rev}}
  }
  return {status:503,body:{error:'Storage changed concurrently. Retry.'}}
}

export async function restoreRecords(rows:Row[]){
  for(let attempt=0;attempt<8;attempt++){
    const snapshot=await readRecords()
    if(snapshot.rows.some(row=>row.id!=='profile'))return false
    if(await write(snapshot,rows))return true
  }
  return false
}

