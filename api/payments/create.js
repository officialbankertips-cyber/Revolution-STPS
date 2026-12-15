import {db,json,method,auth,readBody,prices} from "../../lib/api.js";
const cleanPhone = v => String(v||"").replace(/[^\d]/g,"");
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 const user=await auth(req); if(!user) return json(res,401,{error:"Log in to subscribe."});
 try{
  const {plan,method:payMethod,phone}=await readBody(req);
  if(!["weekly","monthly"].includes(plan) || !["optimapay","skrill","binance","eversend"].includes(payMethod)) return json(res,400,{error:"Choose a valid plan and payment method."});
  const currency=payMethod==="optimapay"?"KES":(user.currency==="USD"?"USD":"KES");
  const custom=await (await db()).collection("settings").findOne({_id:"pricing"});
  const amount=(custom?.prices||prices())[plan][currency];
  const database=await db(), payment={userId:user._id,userEmail:user.email,plan,method:payMethod,currency,amount,status:"pending",createdAt:new Date(),updatedAt:new Date()};
  if(payMethod==="optimapay"){
   const p=cleanPhone(phone);
   const normalized=p.startsWith("0")?"254"+p.slice(1):p;
   if(!/^254[17]\d{8}$/.test(normalized)) return json(res,400,{error:"Enter a valid Kenyan M-Pesa number, e.g. 254712345678."});
   if(!process.env.OPTIMAPAY_API_KEY || !process.env.OPTIMAPAY_API_SECRET || !process.env.OPTIMAPAY_PAYMENT_ACCOUNT_ID) return json(res,503,{error:"M-Pesa is not configured yet. Please contact support or choose another payment method."});
   const reference="RST"+Date.now().toString().slice(-10);
   const response=await fetch((process.env.OPTIMAPAY_BASE_URL||"https://optimapaybridge.co.ke/api/v2")+"/stkpush.php",{method:"POST",headers:{"Content-Type":"application/json","X-API-Key":process.env.OPTIMAPAY_API_KEY,"X-API-Secret":process.env.OPTIMAPAY_API_SECRET},body:JSON.stringify({payment_account_id:Number(process.env.OPTIMAPAY_PAYMENT_ACCOUNT_ID),phone:normalized,amount,reference,description:`Revolution STPS ${plan}`})});
   const result=await response.json();
   if(!response.ok || !result.success) return json(res,502,{error:result.message||"Unable to start M-Pesa STK Push."});
   Object.assign(payment,{phone:normalized,reference,checkoutRequestId:result.checkout_request_id,merchantRequestId:result.merchant_request_id});
  } else {
   payment.instructions={
    skrill:process.env.SKRILL_RECEIVER||"Skrill receiving details will be published soon.",
    binance:process.env.BINANCE_PAY_ID||"Binance Pay ID will be published soon.",
    eversend:process.env.EVERSEND_RECEIVER||"Eversend receiving details will be published soon."
   }[payMethod];
   payment.network=payMethod==="binance"?(process.env.BINANCE_NETWORK||"USDT TRC20"):"";
  }
  const saved=await database.collection("payments").insertOne(payment);
  return json(res,201,{payment:{id:String(saved.insertedId),method:payMethod,amount,currency,status:"pending",instructions:payment.instructions||null,network:payment.network||null,reference:payment.reference||null,message:payMethod==="optimapay"?"STK Push sent. Enter your M-Pesa PIN, then refresh payment status.":"Complete the transfer using the instructions, then contact support with your payment reference for verification."}});
 }catch(e){return json(res,500,{error:e.message||"Could not create payment"});}
}
