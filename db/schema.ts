import {sqliteTable,text,primaryKey} from 'drizzle-orm/sqlite-core';
export const records=sqliteTable('records',{
 owner:text('owner').notNull(),
 id:text('id').notNull(),
 rev:text('rev').notNull(),
 content:text('content')
},t=>[primaryKey({columns:[t.owner,t.id]})])
