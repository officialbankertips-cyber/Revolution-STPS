import {db,json,method,readBody,sign,safeUser} from "../../lib/api.js";
import bcrypt from "bcryptjs";
export default async function handler(req,res){
 if(!method(req,res,["POST"])) return;
 try{
  const {email,password}=await readBody(req), clean=String(email||"").trim().toLowerCase();
  const user=await (await db()).collection("users").findOne({email:clean});
  if(!user || !(await bcrypt.compare(String(password||""),user.password))) return json(res,401,{error:"Incorrect email or password."});
  return json(res,200,{token:sign(user),user:safeUser(user)});
 }catch(e){return json(res,500,{error:"Login failed"});}
}
