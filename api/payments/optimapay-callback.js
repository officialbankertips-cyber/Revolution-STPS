import {db,json,method,readBody,activateSubscription} from "../../lib/api.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 try{
  const body=await readBody(req);
  const ref=String(body.reference||"");
  if(!ref) return json(res,400,{error:"Missing payment reference."});
  const database=await db(), col=database.collection("payments");
  const payment=await col.findOne({reference:ref,method:"optimapay"});
  if(!payment) return json(res,404,{error:"Payment reference not found."});
  if(body.status==="success" && Number(body.amount)===Number(payment.amount)){
   await activateSubscription(database,payment);
   await col.updateOne({_id:payment._id},{$set:{transactionCode:body.mpesa_receipt||body.transaction_id,providerCallbackAt:new Date()}});
  } else if(["failed","cancelled"].includes(String(body.status).toLowerCase())){
   await col.updateOne({_id:payment._id,status:"pending"},{$set:{status:"failed",updatedAt:new Date()}});
  }
  return json(res,200,{success:true});
 }catch(e){return json(res,500,{error:"Callback processing failed."});}
}
