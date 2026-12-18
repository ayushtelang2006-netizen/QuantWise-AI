import React from 'react'

// Display the supplied trace. This component does not run inference.
function Row({items}) {
  return <div className="nodes">{items.map((s,i)=><div key={i}>{s}</div>)}</div>
}
function Step({items,label}) {
  return <><Row items={items}/><div className={'join '+(items.length===2?'pair':'')}>↓ {label}</div></>
}
function Resolution({trace}) {
  const [assume,clause,result,...steps]=trace.split('\n')
  return <>
    <Step items={[clause,assume]} label="Resolve"/>
    {steps.map((s,i)=>{
      const [fact]=s.replace('Resolve with ','').split(' ⇒ ')
      const previous=i===0?result.slice(2):steps[i-1].split(' ⇒ ')[1]
      return <Step key={s} items={[previous,fact]} label="Resolve"/>
    })}
    <Row items={['□  Empty clause']}/>
  </>
}
export default function Proof({r}) {
  const trace=r.proof
  const lines=trace['Forward chaining'].split('\n')
  const facts=lines.slice(0,-2), root=lines.at(-1)
  const no=r.answer==='NO'
  const positive=root.replace(/^¬/,'')
  const missing=positive.replace('HighRisk','HighVolatility')
  return <div className="tree">
    <details open><summary>Forward chaining</summary>
      <Step items={facts} label={r.sub}/><Row items={[root]}/>
      {no&&<p>R1 cannot fire without {missing}. The positive goal is absent.</p>}
    </details>
    <details><summary>Backward chaining</summary>
      {no&&<><Step items={[positive+'?']} label={'R1 '+r.sub.replace(/^R[0-9]+/, '')}/><Row items={[missing+' · missing']}/><p>Positive branch fails. Check the opposite claim separately.</p></>}
      <Step items={[root+'?']} label={r.sub}/><Row items={facts.map(f=>f+' ✓')}/>
    </details>
    <details><summary>Proof by contradiction</summary>
      {no&&<><Step items={['R1  ¬'+missing+' ∨ '+positive,'Assume ¬'+positive]} label={'R1 '+r.sub.replace(/^R[0-9]+/, '')}/>
      <Row items={['¬'+missing]}/><p>No matching positive fact. The negated query is consistent with the facts, so the positive claim cannot reach □.</p>
      <details><summary>Separate proof of the negative answer</summary><Resolution trace={trace['Proof by contradiction']}/></details></>}
      {!no&&<Resolution trace={trace['Proof by contradiction']}/>}
    </details>
  </div>
}
