const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = Number(process.env.PORT) || 3000;
const root = __dirname;
const bin = path.join(root, "node_modules", "stockfish", "bin");
const allowed = {
  "/engine/stockfish-19-lite-single.js": ["stockfish-19-lite-single.js", "text/javascript; charset=utf-8"],
  "/engine/stockfish-19-lite-single.wasm": ["stockfish-19-lite-single.wasm", "application/wasm"]
};
function respond(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, {"Content-Type": type, "X-Content-Type-Options":"nosniff","Cache-Control":"no-cache"});
  res.end(body);
}
const server = http.createServer((req,res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return respond(res,405,"Método não permitido");
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/healthz") {
    const missing = Object.values(allowed).filter(([name])=>!fs.existsSync(path.join(bin,name))).map(([name])=>name);
    return respond(res,missing.length?503:200,missing.length?"Stockfish ausente: "+missing.join(", "):"ok");
  }
  let file, type;
  if (pathname === "/" || pathname === "/index.html") {
    file = path.join(root,"index.html"); type="text/html; charset=utf-8";
  } else if (allowed[pathname]) {
    const [name,mime] = allowed[pathname];
    file=path.join(bin,name);type=mime;
  } else if (pathname === "/favicon.ico") return respond(res,204,"");
  else return respond(res,404,"Arquivo não encontrado");
  fs.stat(file,(err,stat)=>{
    if(err || !stat.isFile()) return respond(res,503,"Arquivo do Stockfish não disponível na instalação");
    res.writeHead(200,{
      "Content-Type":type,
      "Content-Length":stat.size,
      "X-Content-Type-Options":"nosniff",
      "Cache-Control":pathname.startsWith("/engine/")?"public, max-age=86400":"no-cache"
    });
    if(req.method==="HEAD")return res.end();
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(port,"0.0.0.0",()=>console.log("Elo64 pronto na porta "+port));
for(const [name] of Object.values(allowed)){
  const file=path.join(bin,name);
  try{console.log("[Stockfish] arquivo verificado:", name, fs.statSync(file).size, "bytes");}
  catch(e){console.error("[Stockfish] FALTA ARQUIVO:",name,e.code);}
}