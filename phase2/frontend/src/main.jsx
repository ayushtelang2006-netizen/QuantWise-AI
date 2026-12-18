import React, {useState, useEffect, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import './preferences.css'
import {Preferences,usePreferences,Reveal} from './Preferences'
import {Metrics,Insights,Icon,exportChat} from './Insights'
import Proof from './Proof'

const examples = [
  ['01','Sharpe ratio','What is the Sharpe ratio?'],
  ['02','Backtesting','Explain backtesting'],
  ['03','Risk management','What is VaR?'],
  ['04','Python','Rolling volatility in Python']
]
const portfolios = ['A','B','C'].map(x=>'Is Portfolio '+x+' classified as '+(x==='B'?'diversified':'high risk')+'?')
const date = t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})

async function api(path, options) {
  const r=await fetch(path,options)
  if(!r.ok) throw Error(r.status===404?'Chat unavailable. Refresh to update the list.':'Request failed. Try again.')
  return r.json()
}

function Exchange({turn,typing,finish}) {
  const r=turn.reply
  return <article>
    <div className="user">{turn.question}</div>
    <div className="by"><i><Icon name="logo"/></i> ANTON <time>{date(turn.created)}</time></div>
    <Metrics turn={turn}/><h2>{r.answer}</h2>{typing?<Reveal text={r.why} finish={finish}/>:<>
    <p>{r.why}</p>
    {r.note && <blockquote>{r.note}</blockquote>}
    {r.sub && <code>{r.sub}</code>}
    {r.proof && <Proof r={r}/>}
    {r.source && <small>Source · {r.source}</small>}
    {r.hits?.map((h,i)=><details key={i}><summary>{i?'Related':'Source'} · {h.source}</summary>
      <small>{h.title} · Chunk {h.part} · Cosine similarity {h.score.toFixed(3)}</small>
      <p>{h.body}</p></details>)}
  </>}
  </article>
}

function App(){
  const [recent,list]=useState([]), [id,select]=useState(null), [turns,show]=useState([])
  const [text,type]=useState(''), [busy,wait]=useState(false), [error,warn]=useState('')
  const {prefs,change,small,drawer,setDrawer}=usePreferences()
  const [activeTurn,reveal]=useState(null)
  const feed=useRef(null), gesture=useRef(null)
  const expanded=small?drawer:!prefs.collapsed
  function toggleMenu(){
    if(small){setDrawer(!drawer);inspect(false)}
    else change({collapsed:!prefs.collapsed})
  }
  useEffect(()=>{
    if(!prefs.stream)reveal(null)
  },[prefs.stream])
  useEffect(()=>{
    if(!small)return
    function start(e){
      if(!document.querySelector('dialog[open]')&&e.touches.length===1)gesture.current=e.touches[0]
    }
    function end(e){
      const first=gesture.current
      gesture.current=null
      if(!first||!e.changedTouches.length)return
      const dx=e.changedTouches[0].clientX-first.clientX
      const dy=e.changedTouches[0].clientY-first.clientY
      if(Math.abs(dx)<Math.max(55,Math.abs(dy)*1.6))return
      if(first.clientX<32&&dx>0){setDrawer(true);inspect(false)}
      if(dx<0&&drawer)setDrawer(false)
    }
    document.addEventListener('touchstart',start,{passive:true})
    document.addEventListener('touchend',end)
    return ()=>{document.removeEventListener('touchstart',start);document.removeEventListener('touchend',end)}
  },[small,drawer])
  const [stats,update]=useState({}), [insights,inspect]=useState(false)
  const [filter,search]=useState(''), [pending,posting]=useState('')
  const field=useRef(null)
  const shown=recent.filter(c=>c.title.toLowerCase().includes(filter.toLowerCase()))
  async function run(fn){
    if(busy)return
    warn('');wait(true)
    try{await fn()}catch(e){warn(e instanceof TypeError?'Cannot reach ANTON. Check the local server.':e.message)}
    finally{wait(false);posting('')}
  }
  useEffect(()=>{run(async()=>{list(await api('/chats'));update(await api('/stats'))})},[])
  useEffect(()=>{const last=feed.current.querySelector("article:last-child");feed.current.scrollTop=last?last.offsetTop:0},[turns])
  function open(key,rows){
    select(key);show(rows);type('');setDrawer(false);reveal(null);warn('');search('');if(window.innerWidth<1150)inspect(false)
  }
  function send(q){
    if(!q.trim())return
    run(async()=>{
      posting(q)
      const start=performance.now()
      const data=await api('/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q.trim(),chat:id})})
      data.turns.at(-1).elapsed=performance.now()-start
      turns.forEach((t,i)=>{if(data.turns[i]?.id===t.id)data.turns[i].elapsed=t.elapsed})
      list(data.recent);open(data.chat,data.turns)
      if(prefs.stream)reveal(data.turns.at(-1).id)
      requestAnimationFrame(()=>field.current?.focus())
    })
  }
  function remove(c){
    if(!window.confirm('Permanently delete “'+c.title+'” and all its messages?'))return
    run(async()=>{
      await api('/chats/'+c.id,{method:'DELETE'})
      list(recent.filter(x=>x.id!==c.id))
      if(c.id===id)open(null,[])
    })
  }
  return <>
    {drawer&&<button className="shade" aria-label="Dismiss sidebar" onClick={()=>setDrawer(false)}/>}
    <aside id="sidebar" aria-label="Chat history and preferences" className={expanded?'expanded':'folded'} inert={small&&!expanded}>
      <div className="brand"><strong><i><Icon name="logo"/></i> QuantWise</strong>
        <button className="fold" aria-label={expanded?'Collapse sidebar':'Expand sidebar'} aria-expanded={expanded} title={expanded?'Collapse sidebar':'Expand sidebar'} onClick={toggleMenu}><Icon name="panel"/></button>
      </div>
      <button className="new" title="New chat" aria-label="New chat" disabled={busy} onClick={()=>open(null,[])}><Icon name="plus"/><span>New chat</span></button>
      <label><Icon name="search"/><input placeholder="Search chats" aria-label="Search chat titles" value={filter} onChange={e=>search(e.target.value)}/></label>
      <button className="rail" title="Chat history" aria-label="Chat history" onClick={toggleMenu}><Icon name="history"/></button>
      <small>Recent chats</small>
      <nav>{!shown.length&&<p>{filter?'No matching chats.':'Start a conversation to save it here.'}</p>}
      {shown.map(c=><div key={c.id} className={c.id===id?'active':''}>
        <button disabled={busy} title={c.title} onClick={()=>run(async()=>open(c.id,await api('/chats/'+c.id)))}>
          <span>{c.title}</span><time>{date(c.updated)}</time>
        </button>
        <button disabled={busy} aria-label={'Delete '+c.title} title="Delete chat" onClick={()=>remove(c)}><Icon name="trash"/></button>
      </div>)}</nav>
      <Preferences prefs={prefs} change={change}/>
    </aside>
    <main inert={small&&drawer}>
      <header>
        <button className="mobile" aria-label="Open sidebar" aria-controls="sidebar" aria-expanded={drawer} onClick={toggleMenu}><Icon name="menu"/></button>
        <strong>ANTON</strong><span className="local">{stats.docs!=null?'Local mode':'Connecting'}</span>
        <div className="actions">{turns.length>0&&<button aria-label="Export chat" title="Export chat" onClick={()=>exportChat(turns)}><Icon name="save"/></button>}
        <button aria-expanded={insights} onClick={()=>inspect(!insights)}><Icon name="chart"/>{insights?'Close insights':'Insights'}</button></div>
      </header>
      <div className="body"><div className="column">
      <div className="feed" ref={feed}><div className="content">
        {!turns.length?<section>
          <small>QUANTITATIVE FINANCE</small>
          <h1>{prefs.name?'Welcome, '+prefs.name+'.':'What would you like to explore?'}</h1>
          <p>Ask ANTON about a finance concept or trace a portfolio decision.</p>
          <div className="grid">{examples.map(([n,topic,q])=><button key={n} disabled={busy} onClick={()=>send(q)}>
            <i><Icon name={['chart','history','shield','code'][Number(n)-1]}/></i><div><small>{topic}</small>{q}</div><Icon name="arrow"/>
          </button>)}</div>
          <small className="label">Portfolio proofs</small>
          <details className="rulebook">
            <summary>Explore all {stats.rules} classroom rules</summary>
            <p>Try a question to see its proof. These AI-assisted examples use fictional facts.</p>
            {stats.catalog?.map(item=><button key={item.rule} className="proof" disabled={busy} onClick={()=>send(item.question)}>
              <b>{item.rule}</b><span>{item.question}<small>{item.premises.join(' + ')} → {item.result}</small></span><Icon name="arrow"/>
            </button>)}
          </details>
          {portfolios.map((q,i)=><button className="proof" disabled={busy} key={q} onClick={()=>send(q)}><b>{'ABC'[i]}</b>{q}<Icon name="arrow"/></button>)}
        </section>:turns.map(t=><Exchange key={t.id} turn={t} typing={prefs.stream&&activeTurn===t.id} finish={()=>reveal(null)}/>)}
      </div></div>
      <div className="bottom">
        {pending&&<div role="status">Processing your question…</div>}
        {error&&<p role="alert">{error}</p>}
        {activeTurn==null&&turns.at(-1)?.reply.pending&&<div className="chips">{['A','B','C'].map(q=><button disabled={busy} key={q} onClick={()=>send(q)}>Portfolio {q}</button>)}</div>}
        {activeTurn==null&&turns.at(-1)?.reply.goal&&<div className="chips">{['Why?', 'What about A?', 'What about B?', 'What about C?'].map(q=><button disabled={busy} key={q} onClick={()=>send(q)}>{q}</button>)}</div>}
        <form onSubmit={e=>{e.preventDefault();send(text)}}>
          <input ref={field} aria-label="Ask ANTON" placeholder="Ask ANTON about quantitative finance…" value={text} onChange={e=>type(e.target.value)} maxLength={300} disabled={busy}/>
          <button aria-label="Send" disabled={busy||!text.trim()}>{busy?'…':<Icon name="send"/>}</button>
        </form><footer>Rehearsal · Fictional portfolios · For education only</footer>
      </div>
      </div>{insights&&<Insights stats={stats} turns={turns}/>}</div>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
