import data from './library.json'
const stop=new Set(data.stop)
const unknown={answer:'UNKNOWN',why:'I couldn’t find a reliable answer in my local knowledge base.'}
function tokens(q){
 const words=(q.toLowerCase().replace(/\bvar\b/g,'value at risk').replace(/\bsma\b/g,'simple moving average').replace(/\bbacktest\b/g,'backtesting').replace(/\bdiversified\b/g,'diversification').replace(/\b(options|calls|puts|returns|averages|portfolios)\b/g,w=>w.slice(0,-1)).replace(/\b(what|how|explain|define|meaning|tell|calculate|computed|example|formula|difference|between|does|work|please|simple|terms|quantitative|finance|anton)\b/g,' ').match(/\b\w\w+\b/g)||[]).filter(w=>!stop.has(w))
 return words
}
function lookup(q){
 const words=tokens(q), unique=[...new Set(words)]
 if(!words.length)return unknown
 const terms=words.concat(words.slice(1).map((w,i)=>words[i]+' '+w))
 const vec=data.terms.map((t,i)=>data.idf[i]*terms.filter(w=>w===t).length)
 const norm=Math.hypot(...vec)
 if(!norm)return unknown
 const hits=data.rows.map(([source,title,part,body],i)=>{
   const score=data.weights[i].reduce((s,w,j)=>s+w*vec[j],0)/norm
   return {source,title,part,body,score}
 }).sort((a,b)=>b.score-a.score).slice(0,3).filter(h=>{
   const bag=new Set(tokens(h.title+' '+h.body))
   return h.score>=.16 && unique.filter(w=>bag.has(w)).length>=unique.length*.75
 })
 return hits.length?{answer:hits[0].title,why:hits[0].body,hits}:unknown
}
function respond(question,last={}){
 let q=question.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/-/g,' ').replace(/\s+/g,' ')
 if(/^(thanks|thank you)$/.test(q))return {answer:'Anytime.',why:'That explanation came with zero brokerage fees.'}
 if(/^(hi|hello|hey|hi anton)$/.test(q))return {answer:'Hi, I’m ANTON.',why:'Ask about a finance concept or a portfolio example.'}
 if(/^(why|explain why|how do you know|source|show proof)$/.test(q))return last.proof||last.hits?{...last,note:last.proof?'Expand each branch to see the supporting facts.':'Expand the source to check the matching passage.'}:{...unknown,why:'I need a supported claim to explain. Try asking about Portfolio A.'}
 if(/\b(should i|recommend|guaranteed?|predict|buy now|sell now|best stock|what to buy)\b/.test(q))return {answer:'Education only',why:'I can explain concepts, but I can’t recommend trades or promise returns.'}
 if(/\b(cricket|weather|recipe|football|movie|poem|capital of|politics|joke)\b/.test(q))return {answer:'Outside this exercise',why:'My specialty is quantitative finance. Try volatility or backtesting.'}
 if(last.pending&&/^(portfolio )?[abc]$/.test(q))q='is portfolio '+q.at(-1)+' '+last.pending
 if(last.goal&&/^(what|how) about (portfolio )?[a-z]$/.test(q))q='is portfolio '+q.at(-1)+' '+last.goal
 const m=q.match(/^is (?:(?:my|the) )?portfolio(?: ([a-z]))? (?:classified as |considered )?(.+)$/)
 if(m){
   const goal=Object.hasOwn(data.aliases,m[2])?data.aliases[m[2]]:m[2]
   if(data.goals.includes(goal)){
     if(!m[1])return {answer:'Which portfolio?',why:'Choose A, B or C from the classroom examples.',pending:goal}
     return data.examples[m[1]+goal]||unknown
   }
 }
 if(/\bportfolio [a-z]\b/.test(q))return unknown
 return lookup(q)
}
const key='quantwise.web.chats.1'
let memory=[]
function read(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return memory}}
function write(rows){memory=rows;try{localStorage.setItem(key,JSON.stringify(rows))}catch{throw Error('Browser storage is unavailable or full. Enable site storage or clear old chats.')}}
export async function api(path,opt={}){
 const rows=read()
 const recent=()=>rows.map(({id,title,updated})=>({id,title,updated}))
 if(path==='/stats')return {docs:new Set(data.rows.map(r=>r[0])).size,chunks:data.rows.length,rules:data.catalog.length,catalog:data.catalog}
 if(path==='/chats')return recent()
 if(path==='/chat'){
  const {question,chat}=JSON.parse(opt.body)
  const item=chat?rows.find(c=>c.id===chat):{id:crypto.randomUUID(),title:question.slice(0,70),turns:[]}
  if(!item)throw Error('Conversation unavailable. Refresh to update.')
  const start=performance.now()
  const reply={...respond(question,item.turns.at(-1)?.reply)}
  reply.processing_ms=performance.now()-start
  item.updated=new Date().toISOString()
  item.turns.push({id:crypto.randomUUID(),created:item.updated,question,reply})
  if(chat)rows.splice(rows.indexOf(item),1)
  rows.unshift(item);write(rows)
  return {chat:item.id,turns:item.turns,recent:recent()}
 }
 const id=path.split('/').at(-1)
 if(opt.method==='DELETE'){write(rows.filter(c=>c.id!==id));return {}}
 const item=rows.find(c=>c.id===id)
 if(!item)throw Error('Chat unavailable. Refresh to update.')
 return item.turns
}
