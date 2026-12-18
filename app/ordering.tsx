import {useRef, useState, type PointerEvent} from 'react'
import {ArrowDownUp, ChevronDown, ChevronUp, GripVertical} from 'lucide-react'
import {createPortal} from 'react-dom'
import {Item} from './model'
import {Dialog, useApp} from './ui'

type Row = {id:string, title:string, detail?:string}

function moved<T>(rows:T[], from:number, to:number) {
  const next=rows.slice()
  const [row]=next.splice(from,1)
  next.splice(to,0,row)
  return next
}

export function SortRows({rows, change, remove}:{
  rows:Row[], change:(ids:string[])=>void, remove?:(id:string)=>void
}) {
  const list=useRef<HTMLDivElement>(null)
  const [drag, setDrag]=useState<{from:number,to:number}|null>(null)

  function move(from:number,to:number) {
    if(from===to||to<0||to>=rows.length)return
    change(moved(rows,from,to).map(row=>row.id))
    requestAnimationFrame(()=>{
      list.current?.children[to]?.scrollIntoView({block:'nearest'})
    })
  }
  function hover(e:PointerEvent<HTMLButtonElement>) {
    if(!drag||!list.current)return
    const dialog=list.current.closest('dialog')!
    const bounds=dialog.getBoundingClientRect()
    if(e.clientY<bounds.top+60)dialog.scrollTop-=16
    if(e.clientY>bounds.bottom-60)dialog.scrollTop+=16
    let closest=drag.from, distance=Infinity
    Array.from(list.current.children).forEach((row,index)=>{
      const box=row.getBoundingClientRect()
      const delta=Math.abs(e.clientY-(box.top+box.height/2))
      if(delta<distance){closest=index;distance=delta}
    })
    if(closest!==drag.to)setDrag({...drag,to:closest})
  }
  return <div ref={list} className="sortRows">
    {rows.map(({id,title,detail},i)=>{
      const label=title||'Item '+(i+1)
      const target=drag&&drag.to===i&&drag.from!==i
      return <div key={id} className={'sortRow '+(drag?.from===i?'moving':target?drag.from<i?'after':'before':'')}>
        <button type="button" className="grip" aria-label={'Move '+label}
          onPointerDown={e=>{
            if(e.button!==0)return
            e.currentTarget.setPointerCapture(e.pointerId)
            setDrag({from:i,to:i})
          }}
          onPointerMove={hover}
          onPointerUp={()=>{if(drag)move(drag.from,drag.to);setDrag(null)}}
          onPointerCancel={()=>setDrag(null)}
          onKeyDown={e=>{
            if(e.key==='ArrowUp'||e.key==='ArrowDown'){
              e.preventDefault()
              move(i,i+(e.key==='ArrowUp'?-1:1))
            }
          }}><GripVertical size={19}/></button>
        <span className="grow">{label}{detail&&<small>{detail}</small>}</span>
        <button className="icon" type="button" disabled={!i} aria-label={'Move '+label+' up'} onClick={()=>move(i,i-1)}><ChevronUp/></button>
        <button className="icon" type="button" disabled={i===rows.length-1} aria-label={'Move '+label+' down'} onClick={()=>move(i,i+1)}><ChevronDown/></button>
        {remove&&<button type="button" className="quiet" aria-label={'Hide '+label} onClick={()=>remove(id)}>Hide</button>}
      </div>
    })}
  </div>
}

export function ArrangeButton({name,rows,commit,reset}:{
  name:string,rows:Row[],commit:(ids:string[])=>void,reset?:()=>void
}){
  const [draft,edit]=useState<Row[]|null>(null)
  if(rows.length<2&&!reset)return null
  const label='Reorder '+name
  return <>
    <button type="button" className="icon arrange" title={label} aria-label={label}
      onClick={()=>edit(rows)}><ArrowDownUp/></button>
    {draft&&createPortal(<Dialog title={label} close={()=>edit(null)}>
      <SortRows rows={draft} change={ids=>edit(ids.map(id=>draft.find(row=>row.id===id)!))}/>
      <div className="sortFooter between">
        {reset?<button className="quiet" type="button" onClick={()=>{reset();edit(null)}}>Reset order</button>:<span/>}
        <button className="primary" type="button" onClick={()=>{commit(draft.map(row=>row.id));edit(null)}}>Save order</button>
      </div>
    </Dialog>,document.body)}
  </>
}

export function ordered(items:Item[], scope:string, rows:Item[]) {
  const saved=items.find(item=>item.id==='order:'+scope)?.order
  if(!saved)return rows
  const rank=new Map(saved.map((id,i)=>[id,i]))
  return rows.slice().sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
}

export function Reorder({name,scope,rows,all=rows}:{
  name:string,scope:string,rows:Item[],all?:Item[]
}){
  const {items,save,remove}=useApp()
  const id='order:'+scope
  const existing=items.some(item=>item.id===id)
  if(rows.length<2&&!existing)return null
  function commit(ids:string[]){
    // Keep hidden rows in their original slots when a filter is active.
    const selected=new Set(ids)
    let index=0
    const order=all.map(row=>selected.has(row.id)?ids[index++]:row.id)
    save({id,kind:'config',title:name,order})
  }
  return <ArrangeButton name={name} rows={rows.map(row=>({
    id:row.id,title:row.title||row.details?.slice(0,60)||'Untitled',
    detail:row.subject||row.time
  }))} commit={commit} reset={existing?()=>remove(id):undefined}/>
}

