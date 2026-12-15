import {db,json,method,auth,readBody,prices} from "../../lib/api.js";
export default async function handler(req,res){
 if(req.method==="GET"){
  const d=await db(), custom=await d.collection("settings").findOne({_id:"pricing"});
  return json(res,200,{prices:custom?.prices||prices()});
 }
 if(req.method==="PATCH"){
  if(!await auth(req,true)) return json(res,403,{error:"Administrator access required."});
  const b=await readBody(req), valid=["weekly","monthly"].every(p=>["KES","USD"].every(c=>Number.isFinite(Number(b.prices?.[p]?.[c])) && Number(b.prices[p][c])>0));
  if(!valid) return json(res,400,{error:"Provide positive KES and USD prices for both plans."});
  const d=await db();
  await d.collection("settings").updateOne({_id:"pricing"},{$set:{prices:b.prices,updatedAt:new Date()}},{upsert:true});
  return json(res,200,{success:true,prices:b.prices});
 }
 return json(res,405,{error:"Method not allowed"});
}
