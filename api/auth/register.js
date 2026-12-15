import {db,json,method,readBody,sign,safeUser} from "../../lib/api.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 try{
  const {name,email,password,country,currency}=await readBody(req);
  const cleanEmail=String(email||"").trim().toLowerCase();
  if(!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || String(password||"").length<8) return json(res,400,{error:"Enter your name, a valid email and a password of at least 8 characters."});
  const database=await db(), users=database.collection("users");
  if(await users.findOne({email:cleanEmail})) return json(res,409,{error:"Email already exists. Please log in."});
  const role=cleanEmail===(process.env.ADMIN_EMAIL||"").trim().toLowerCase()?"admin":"member";
  const user={name:String(name).trim().slice(0,80),email:cleanEmail,password:await (await import("bcryptjs")).default.hash(password,12),country:String(country||"").slice(0,80),currency:currency==="USD"?"USD":"KES",role,createdAt:new Date(),subscription:{status:"inactive"}};
  const result=await users.insertOne(user); user._id=result.insertedId;
  return json(res,201,{token:sign(user),user:safeUser(user)});
 }catch(e){return json(res,500,{error:e.message||"Registration failed"});}
}
