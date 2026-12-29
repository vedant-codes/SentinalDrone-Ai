export default async function handler(req:any,res:any){
 const key=process.env.GEMINI_API_KEY;
 const{question,context}=req.body??{};
 if(req.method!=='POST'||!key||typeof question!=='string')return res.status(503).json({error:'fallback'});
 try{
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL??'gemini-flash-latest'}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:`Answer only from these frames and alerts. Cite [frameId @ time].\n${String(context).slice(0,20000)}\nQuestion: ${question.slice(0,500)}`}]}]}),signal:AbortSignal.timeout(8000)});
  const text=(await r.json()).candidates?.[0]?.content?.parts?.[0]?.text;
  return text?res.status(200).json({text}):res.status(502).json({error:'fallback'});
 }catch{return res.status(502).json({error:'fallback'})}
}
