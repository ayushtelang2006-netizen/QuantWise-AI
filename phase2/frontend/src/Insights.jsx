import React,{useState} from 'react'

const icons={
 panel:'M3 4H21V20H3ZM9 4V20',
 wave:'M2 10V14M6 6V18M10 3V21M14 8V16M18 5V19M22 10V14',
 moon:'M21 14A9.5 9.5 0 0 1 10 3A9.5 9.5 0 1 0 21 14Z',
 sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
 person:'M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21V19Q4 14 12 14Q20 14 20 19V21',
 edit:'M16 4L20 8M4 20L9 19L22 6L18 2L5 15ZM13 21H21',
 close:'M6 6L18 18M6 18L18 6',
 chart:'M3 21V4M3 21H22M7 16V12M13 16V6M19 16V9',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 clock:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6V12L16 14',
 arrow:'M5 12H19M13 6L19 12L13 18',
 send:'M12 20V4M5 11L12 4L19 11',
 copy:'M9 9H21V21H9ZM15 6V3H3V15H6',
 check:'M4 12L10 18L21 6',
 save:'M12 3V15M6 9L12 15L18 9M3 16V21H21V16',
 shield:'M12 2L3 6V11Q3 18 12 22Q21 18 21 11V6ZM8 12L11 15L16 9',
 code:'M7 7L2 12L7 17M17 7L22 12L17 17M14 4L10 20',
 history:'M3 12A9 9 0 1 1 6 19M3 5V12H9M12 7V12L16 14',
 search:'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16L22 22',
 trash:'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
 logo:'M2 16L8 10L12 14L22 4M15 4H22V11M2 21H22',
 chat:'M4 4H20V17H10L4 21Z',
 plus:'M12 4V20M4 12H20',
 menu:'M3 5H21M3 12H21M3 19H21'
}
export function Icon({name}){
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>
}
const ms=n=>n==null?'Unmeasured':n<.01?'<0.01 ms':n.toFixed(2)+' ms'
function mode(r){
 if(r.pending)return 'Clarification'
 if(r.answer==='UNKNOWN')return 'Insufficient evidence'
 if(r.proof)return 'Rule inference'
 if(r.hits)return 'TF-IDF search'
 if(['Education only','Outside this exercise'].includes(r.answer))return 'Guardrail'
 return 'Dialogue'
}
function plain(t){
 const r=t.reply
 return [r.answer,r.why,r.note,r.sub,r.source,...Object.entries(r.proof||{}).map(([a,b])=>a+'\n'+b),...(r.hits||[]).map(h=>h.source+' · '+h.title+' · '+h.score)].filter(Boolean).join('\n')
}
export function exportChat(turns){
 const data=turns.map(t=>[t.created,t.question,plain(t),'Server processing '+ms(t.reply.processing_ms)].join('\n')).join('\n\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}))
 a.download='QuantWise-chat.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export function Metrics({turn}){
 const [status,set]=useState('Copy')
 const r=turn.reply
 async function copy(){
  try{await navigator.clipboard.writeText(plain(turn));set('Copied')}catch{set('Copy blocked')}
  setTimeout(()=>set('Copy'),1800)
 }
 return <>
  <div className="metrics">
    <span title="Time spent constructing this answer on the local server"><Icon name="clock"/> {ms(r.processing_ms)} processing</span>
    {turn.elapsed!=null&&<span title="Browser request through receipt of the full response">{ms(turn.elapsed)} round trip</span>}
    <span>{mode(r)}</span>
    <button onClick={copy}><Icon name={status==='Copied'?'check':'copy'}/>{status}</button>
  </div>
  {r.hits?.length>0&&<div className="match" title="Cosine similarity measures text overlap. It is not a probability of correctness.">
    <span>Top cosine similarity</span><meter min="0" max="1" value={r.hits[0].score}/><b>{r.hits[0].score.toFixed(3)}</b>
  </div>}
 </>
}
export function Insights({turns,stats}){
 const times=turns.map(t=>t.reply.processing_ms).filter(Number.isFinite)
 const peak=Math.max(...times,.001)
 return <div className="insights">
  <strong>Session insights</strong>
  <dl>{[['Questions',turns.length],['Mean processing',times.length?ms(times.reduce((a,b)=>a+b)/times.length):'—'],['Proof responses',turns.filter(t=>t.reply.proof).length],['Search responses',turns.filter(t=>t.reply.hits).length],['Unknown answers',turns.filter(t=>t.reply.answer==='UNKNOWN').length]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  {times.length>0&&<><small>Recent processing times</small><div className="bars">{times.slice(-12).map((t,i)=><div key={i} title={ms(t)} style={{height:Math.max(3,100*t/peak)+'%'}}/>)}</div>
  <p>Oldest to newest · Peak {ms(peak)}</p></>}
  <strong>Local knowledge</strong>
  <dl>{[['Documents',stats.docs],['Passages',stats.chunks],['Classroom rules',stats.rules],['External AI calls','0']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v??'—'}</dd></div>)}</dl>
  <p>Processing measures answer construction. Round trip includes transport and storage. Only processing time is saved. Earlier untimed replies are excluded from the mean.</p>
 </div>
}
