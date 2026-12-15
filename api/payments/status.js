import {db,json,method,auth,oid,activateSubscription} from "../../lib/api.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"])) return;
 const user=await auth(req); if(!user) return json(res,401,{error:"Log in first."});
 try{
  const id=oid(req.query.id); if(!id) return json(res,400,{error:"Invalid payment ID."});
  const database=await db(), col=database.collection("payments");
  const payment=await col.findOne({_id:id,userId:user._id}); if(!payment) return json(res,404,{error:"Payment not found."});
  if(payment.method==="optimapay" && payment.status==="pending" && payment.checkoutRequestId){
   const r=await fetch((process.env.OPTIMAPAY_BASE_URL||"https://optimapaybridge.co.ke/api/v2")+"/status.php",{method:"POST",headers:{"Content-Type":"application/json","X-API-Key":process.env.OPTIMAPAY_API_KEY||"","X-API-Secret":process.env.OPTIMAPAY_API_SECRET||""},body:JSON.stringify({checkout_request_id:payment.checkoutRequestId})});
   const result=await r.json();
   if(result.status==="completed" && Number(result.amount)===Number(payment.amount)){
    await activateSubscription(database,payment);
    payment.status="paid"; payment.transactionCode=result.transaction_code;
   } else if(result.status==="failed"){
    await col.updateOne({_id:id},{$set:{status:"failed",updatedAt:new Date()}});
    payment.status="failed";
   }
  }
  const latest=await col.findOne({_id:id},{projection:{checkoutRequestId:0,merchantRequestId:0}});
  return json(res,200,{payment:{id:String(latest._id),status:latest.status,method:latest.method,amount:latest.amount,currency:latest.currency,transactionCode:latest.transactionCode||null}});
 }catch(e){return json(res,500,{error:"Could not verify payment status."});}
}
