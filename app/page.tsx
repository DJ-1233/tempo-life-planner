import {requirePlannerUser} from './chatgpt-auth'
import Planner from './planner'
export const dynamic='force-dynamic'
export default async function Page(){
 const user=await requirePlannerUser()
 return <Planner owner={user.userId} initialName={user.fullName.split(' ')[0]}/>
}

