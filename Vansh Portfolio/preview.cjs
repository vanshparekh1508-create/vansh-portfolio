const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'dist')
const types={'.mp3':'audio/mpeg','.jpg':'image/jpeg','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.mp4':'video/mp4','.woff2':'font/woff2','.png':'image/png','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'}
const port=Number(process.argv[2])||4173
const server=http.createServer((req,res)=>{
 const fail=()=>{res.writeHead(404);res.end('Not found'); console.log('404',req.url)}
 try{
 let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 if(!['HEAD','GET'].includes(req.method)||!/^\/[a-zA-Z0-9/_.-]*$/.test(name)||name.includes('..'))return fail()
 if(/^\/(home|work|my-story)\/?$/.test(name))name='/index.html'
 let file=path.join(root,name)
 if(fs.statSync(file).isDirectory()){
 if(!name.endsWith('/')){res.writeHead(302,{Location:name+'/'+new URL(req.url,'http://localhost').search});return res.end()}
 file=path.join(file,'index.html')}
 const size=fs.statSync(file).size
 let start=0,end=size-1
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 if(range){start=Number(range[1]);end=Math.min(end,Number(range[2]||end));if(start>end){res.writeHead(416);return res.end()}res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)}
 res.writeHead(range?206:200,{'Content-Length':end+1-start,'Content-Type':types[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'})
 if(req.method==='HEAD')return res.end()
 fs.createReadStream(file,{start,end}).pipe(res)
 }catch{fail()}
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/home'))



