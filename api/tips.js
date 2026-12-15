import {db,json,method,auth,readBody,oid} from "../lib/api.js";
export default async function handler(req,res){
 try{
  const database=await db(), col=database.collection("tips");
  if(req.method==="GET"){
   const type=req.query.type==="vip"?"vip":"free", user=await auth(req);
   if(type==="vip" && (!user || (user.role!=="admin" && !(user.subscription?.status==="active" && user.subscription.expiresAt>new Date())))) return json(res,403,{error:"VIP subscription required."});
   const docs=await col.find({type}).sort({matchDate:1,createdAt:-1}).limit(100).toArray();
   return json(res,200,{tips:docs.map(t=>({...t,_id:String(t._id)}))});
  }
  if(req.method==="POST" || req.method==="PATCH"){
   const user=await auth(req,true); if(!user) return json(res,403,{error:"Administrator access required."});
   const body=await readBody(req);
   if(req.method==="POST"){
    const required=["match","league","matchDate","prediction","odds","type"];
    if(required.some(k=>!body[k]) || !["free","vip"].includes(body.type) || !Number.isFinite(Number(body.odds)) || Number(body.odds)<=1) return json(res,400,{error:"Complete all fields. Odds must be greater than 1.00."});
    const tip={match:String(body.match).slice(0,120),league:String(body.league).slice(0,80),matchDate:new Date(body.matchDate),prediction:String(body.prediction).slice(0,100),odds:Number(body.odds),type:body.type,status:"pending",createdAt:new Date(),updatedAt:new Date()};
    const result=await col.insertOne(tip); return json(res,201,{tip:{...tip,_id:String(result.insertedId)}});
   }
   const id=oid(body.id); if(!id) return json(res,400,{error:"Invalid tip ID."});
   const update={updatedAt:new Date()};
   for(const k of ["match","league","prediction"]) if(body[k]!==undefined) update[k]=String(body[k]).slice(0,120);
   if(body.odds!==undefined) update.odds=Number(body.odds);
   if(body.status!==undefined && ["pending","won","lost","void","postponed"].includes(body.status)) update.status=body.status;
   const result=await col.updateOne({_id:id},{$set:update});
   return json(res,result.matchedCount?200:404,{success:!!result.matchedCount});
  }
  return json(res,405,{error:"Method not allowed"});
 }catch(e){return json(res,500,{error:e.message||"Tips request failed"});}
}
