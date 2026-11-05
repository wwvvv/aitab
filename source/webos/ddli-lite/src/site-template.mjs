// Public template reads site settings only. It never updates member documents.
export function createSiteTemplate({fallback,readDefault,createTemplate}){
 async function currentTemplate(){
  const custom=await readDefault();
  return custom==null?fallback:createTemplate(custom);
 }
 return {async snapshot(version){
  const value=(await currentTemplate()).snapshot();
  if(value.version!==version)throw Object.assign(Error('Template version no longer available'),{status:404});
  return value;
 },async handle(request){
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{'Cache-Control':'no-store'}});
  try{
  const current=await currentTemplate();
  return current.handle(request);
  }catch{return Response.json({code:503,msg:'Default template unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
 }};
}

