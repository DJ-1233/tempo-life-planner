import {z} from 'zod'
const kind=z.enum(['task','event','birthday','school','workout','session','plan','note','habit','tick','config','weight'])
const date=z.string().regex(/^\d{4}-\d\d-\d\d$/)
const id=z.string().regex(/^[a-zA-Z0-9:_-]{1,145}$/)
export const itemSchema=z.object({
 id,kind,title:z.string().max(250),date:date.optional(),time:z.string().max(8).optional(),
 details:z.string().max(50000).optional(),subject:z.string().max(100).optional(),tag:z.string().max(50).optional(),
 completed:date.optional(),pinned:z.boolean().optional(),clear:z.boolean().optional(),
 repeat:z.enum(['Daily','Weekly','Yearly','Once','OneDay']).optional(),
 order: z.array(id).max(5000).optional(),
 exercises: z.array(z.object({
   name: z.string().max(120),
   timed: z.boolean().optional(),
   sets: z.array(z.object({
     kg: z.string().max(15),
     reps: z.string().max(10),
     seconds: z.string().max(15).optional()
   })).max(60)
 })).max(60).optional(),
 steps:z.array(z.object({id,title:z.string().max(250)})).max(150).optional(),
 updated:z.number().optional(),link:id.optional()
})
export const changeSchema=z.object({owner:z.string(),id,base:z.string().max(50),rev:z.string().uuid(),data:itemSchema.nullable()})

