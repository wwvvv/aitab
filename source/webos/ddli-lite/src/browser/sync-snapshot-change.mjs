function positionExtension(before,after){
 if(typeof before!=='string'||typeof after!=='string'||before===after)return false;
 const parse=value=>{
  if(!/^\d+:\d+,\d+(;\d+:\d+,\d+)*$/.test(value))return null;
  const entries=value.split(';').map(part=>part.split(':'));
  const map=new Map(entries);
  return map.size===entries.length?map:null;
 };
 const old=parse(before),next=parse(after);
 return !!old&&!!next&&next.size>old.size&&[...old].every(([column,position])=>next.get(column)===position);
}

// New viewport columns are derived layout caches, not user edits. Existing
// positions, removed columns, item order and all other content remain significant.
export function hasSnapshotEdits(before,after){
 function same(a,b,kind='root'){
  if(Object.is(a,b))return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  if(keys.length!==Object.keys(b).length)return false;
  return keys.every(key=>{
   if(!Object.hasOwn(b,key))return false;
   if(kind==='entry'&&key==='pos'&&positionExtension(a[key],b[key]))return true;
   const next=kind==='root'&&key==='desktop'?'desktop':kind==='desktop'&&key==='navConfig'?'nav':kind==='nav'?'entry':kind==='entry'&&key==='children'?'nav':'value';
   return same(a[key],b[key],next);
  });
 }
 return !same(before,after);
}
