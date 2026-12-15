import {db,json,method,auth} from "../../lib/api.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"])) return;
 if(!await auth(req,true)) return json(res,403,{error:"Administrator access required."});
 const d=await db(), now=new Date();
 const [users,tips,pending,paid,active]=await Promise.all([
  d.collection("users").countDocuments(),d.collection("tips").countDocuments(),
  d.collection("payments").countDocuments({status:"pending"}),d.collection("payments").countDocuments({status:"paid"}),
  d.collection("users").countDocuments({"subscription.status":"active","subscription.expiresAt":{$gt:now}})
 ]);
 return json(res,200,{users,tips,pendingPayments:pending,paidPayments:paid,activeSubscribers:active});
}
