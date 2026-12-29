import react from '@vitejs/plugin-react';
import {defineConfig,loadEnv} from 'vite';
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'GEMINI_');Object.assign(process.env,env);
 return{plugins:[react(),{name:'local-api',configureServer(server){
  server.middlewares.use(async(req:any,res:any,next:any)=>{
   const name=req.url?.match(/^\/api\/(ask|analyze-frame)$/)?.[1];if(!name)return next();
   let raw='';for await(const c of req)raw+=c;
   res.status=(n:number)=>{res.statusCode=n;return res};res.json=(o:unknown)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))};
   try{req.body=JSON.parse(raw||'{}');await(await server.ssrLoadModule(`/api/${name}.ts`)).default(req,res)}catch{res.status(500).json({error:'Local API error'})}
  });
 }}]};
});
