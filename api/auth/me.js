import {json,method,auth,safeUser} from "../../lib/api.js";
export default async function handler(req,res){
 if(!method(req,res,["GET"])) return;
 const user=await auth(req); if(!user) return json(res,401,{error:"Please log in."});
 return json(res,200,{user:safeUser(user)});
}
