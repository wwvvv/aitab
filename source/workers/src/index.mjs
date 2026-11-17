import {handleRequest} from './runtime.mjs';
export default {
 async fetch(request,env,ctx){
  try{return await handleRequest(request,env,ctx);}
  catch(error){const status=[400,401,403,404,405,409,410,413,415,429,502,503].includes(error.status)?error.status:503;return Response.json({code:status,msg:error.status?error.message:'服务暂时不可用'},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
 }
};
