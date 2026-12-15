import {db,json,method,auth,readBody,oid,activateSubscription} from "../../lib/api.js";
export default async function handler(req,res){
 if(!await auth(req,true)) return json(res,403,{error:"Administrator access required."});
 const d=await db(), col=d.collection("payments");
 if(req.method==="GET"){
  const items=await col.find({}).sort({createdAt:-1}).limit(100).toArray();
  return json(res,200,{payments:items.map(p=>({_id:String(p._id),userEmail:p.userEmail,plan:p.plan,method:p.method,amount:p.amount,currency:p.currency,status:p.status,createdAt:p.createdAt,reference:p.reference,transactionCode:p.transactionCode}))});
 }
 if(req.method==="PATCH"){
  const b=await readBody(req), id=oid(b.id);
  if(!id || !["paid","rejected"].includes(b.action)) return json(res,400,{error:"Invalid payment action."});
  const p=await col.findOne({_id:id}); if(!p) return json(res,404,{error:"Payment not found."});
  if(b.action==="paid" && p.status!=="paid") await activateSubscription(d,p);
  if(b.action==="rejected") await col.updateOne({_id:id,status:"pending"},{$set:{status:"rejected",updatedAt:new Date()}});
  return json(res,200,{success:true});
 }
 return json(res,405,{error:"Method not allowed"});
}
