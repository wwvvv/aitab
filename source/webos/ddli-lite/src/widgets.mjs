import {parseWidget,parseWidgetQuery} from './widget-contract.mjs';
const fields='id,name,description,icon,categories,sort_order AS "sortOrder",published,recommended,review_note AS "reviewNote",original->>\'component\' AS component';
const publicRow=r=>({...r.original,_id:r.id,name:r.name,description:r.description,src:r.icon,categorys:r.categories});
export function createWidgets({pool}){
 return {
  async listPublic(params=new URLSearchParams()){
   const {category,q,page,size,sortKey}=parseWidgetQuery(params),values=[category,q];
   const where="published AND ($1='' OR $1=ANY(categories)) AND ($2='' OR position(lower($2) in lower(name||' '||description))>0)";
   const count=Number((await pool.query('SELECT count(*) AS count FROM itab_lite.public_widgets WHERE '+where,values)).rows[0].count);
   // Popularity remains the original snapshot, never a fabricated local counter.
   const order=sortKey==='downloadCount'?"COALESCE((original->>'downloadCount')::bigint,0) DESC,sort_order,id":'sort_order,id';
   const rows=(await pool.query('SELECT * FROM itab_lite.public_widgets WHERE '+where+' ORDER BY '+order+' LIMIT $3 OFFSET $4',[...values,size,(page-1)*size])).rows;
   return {code:200,data:rows.map(publicRow),count,page,size,pages:Math.ceil(count/size)};
  },
  async random(){const rows=(await pool.query('SELECT * FROM itab_lite.public_widgets WHERE published AND recommended ORDER BY random() LIMIT 6')).rows;return {code:200,data:rows.map(publicRow)};},
  async list(db,params){
   const {category,q,status,recommended,page:requested,size}=parseWidgetQuery(params,true),values=[category,q,status,recommended];
   const where="($1='' OR $1=ANY(categories)) AND ($2='' OR position(lower($2) in lower(name||' '||description||' '||(original->>'component')))>0) AND ($3='all' OR published=($3='published')) AND ($4='all' OR recommended=($4='yes'))";
   const total=Number((await db.query('SELECT count(*) AS total FROM itab_lite.public_widgets WHERE '+where,values)).rows[0].total),page=Math.min(requested,Math.max(1,Math.ceil(total/size)));
   const items=(await db.query('SELECT '+fields+' FROM itab_lite.public_widgets WHERE '+where+' ORDER BY sort_order,id LIMIT $5 OFFSET $6',[...values,size,(page-1)*size])).rows;
   return {items,total,page,pageSize:size};
  },
  async save(db,id,input){
   if(!/^[a-f0-9]{24}$/.test(id||''))throw Object.assign(Error('Invalid widget ID'),{status:400});
   const v=parseWidget(input);
   const row=(await db.query('SELECT original,review_note FROM itab_lite.public_widgets WHERE id=$1 FOR UPDATE',[id])).rows[0];
   if(!row)throw Object.assign(Error('Widget not found'),{status:404});
   if(v.published&&row.original.component==='pdfConvert')throw Object.assign(Error('PDF remains deferred'),{status:409});
   await db.query('UPDATE itab_lite.public_widgets SET name=$2,description=$3,icon=$4,categories=$5,sort_order=$6,published=$7,recommended=$8 WHERE id=$1',[id,v.name,v.description,v.icon,v.categories,v.sortOrder,v.published,v.recommended]);return {id};
  },
 };
}
