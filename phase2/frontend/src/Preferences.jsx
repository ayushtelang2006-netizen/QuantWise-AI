import React,{useEffect,useState,useRef,useLayoutEffect} from 'react'
import {Icon} from './Insights'

const key='quantwise.preferences.v1'
const mobile=window.matchMedia('(max-width:850px)')
const defaults={dark:false,stream:!matchMedia('(prefers-reduced-motion: reduce)').matches,collapsed:false,name:'',role:'Student',color:'#2860cf'}

export function usePreferences(){
 const [prefs,save]=useState(()=>{
   try{return {...defaults,...JSON.parse(localStorage.getItem(key))}}
   catch{return defaults}
 })
 const [small,resize]=useState(mobile.matches)
 const [drawer,setDrawer]=useState(false)
 function change(patch){save(old=>({...old,...patch}))}
 useLayoutEffect(()=>{
   document.documentElement.dataset.theme=prefs.dark?'dark':'light'
   try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
 },[prefs])
 useEffect(()=>{
   const adapt=()=>{resize(mobile.matches);setDrawer(false)}
   const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))setDrawer(false)}
   mobile.addEventListener('change',adapt)
   document.addEventListener('keydown',escape)
   return ()=>{mobile.removeEventListener('change',adapt);document.removeEventListener('keydown',escape)}
 },[])
 return {prefs,change,small,drawer,setDrawer}
}

const colors={'Blue':'#2860cf','Teal':'#08786e','Violet':'#7044bd','Berry':'#b33b67','Slate':'#3b5068'}
function Avatar({name,color}){
 const words=name.trim().split(/\s+/)
 const initials=words.filter((_,i)=>!i||i===words.length-1).map(w=>Array.from(w)[0]).join('').toUpperCase()
 return <span className="avatar" style={{background:color}}>{initials||<Icon name="person"/>}</span>
}

function Profile({prefs,change}){
 const dialog=useRef(null)
 const [draft,edit]=useState(prefs)
 return <>
   <button className="profile" aria-label="Edit profile" title="Edit profile" onClick={()=>{edit(prefs);dialog.current.showModal()}}>
     <Avatar {...prefs}/><span className="identity"><strong>{prefs.name||'My profile'}</strong><small>{prefs.role} · Local</small></span><Icon name="edit"/>
   </button>
   <dialog ref={dialog} aria-labelledby="profile-title" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
     <form onSubmit={e=>{
       e.preventDefault()
       change({name:draft.name.trim(),role:draft.role,color:draft.color})
       dialog.current.close()
     }}>
       <div className="dialog-head"><Avatar {...draft}/><h2 id="profile-title">Your profile</h2><button type="button" aria-label="Close profile" onClick={()=>dialog.current.close()}><Icon name="close"/></button></div>
       <label>Display name<input placeholder="Your name" maxLength={40} value={draft.name} onChange={e=>edit({...draft,name:e.target.value})}/></label>
       <label>Role<select value={draft.role} onChange={e=>edit({...draft,role:e.target.value})}>{['Student','Educator','Researcher','Professional','Learner'].map(s=><option key={s}>{s}</option>)}</select></label>
       <fieldset><legend>Avatar color</legend>{Object.entries(colors).map(([label,color])=><button type="button" aria-label={label} key={label} aria-pressed={color===draft.color} style={{background:color}} onClick={()=>edit({...draft,color})}>{color===draft.color&&<Icon name="check"/>}</button>)}</fieldset>
       <p>Saved in this browser. Profile changes don’t separate or delete chats.</p>
       <div className="dialog-actions"><button type="button" onClick={()=>dialog.current.close()}>Cancel</button><button className="primary">Save changes</button></div>
     </form>
   </dialog>
 </>
}

export function Preferences({prefs,change}){
 return <div className="preferences">
   <button role="switch" aria-label="Response streaming" aria-checked={prefs.stream} title="Reveal new answers gradually" onClick={()=>change({stream:!prefs.stream})}>
    <Icon name="wave"/><span>Response streaming</span><span className="switch"/>
   </button>
   <button role="switch" aria-label="Dark mode" aria-checked={prefs.dark} title={prefs.dark?'Use light mode':'Use dark mode'} onClick={()=>change({dark:!prefs.dark})}>
    <Icon name={prefs.dark?'moon':'sun'}/><span>Dark mode</span><span className="switch"/>
   </button>
   <Profile prefs={prefs} change={change}/>
 </div>
}

// Animate only newly returned text. Saved turns always contain the complete answer.
export function Reveal({text,finish}){
 const parts=text.match(/\S+\s*/g)||[]
 const [count,advance]=useState(1)
 const end=useRef(null)
 const done=useRef(finish)
 done.current=finish
 useEffect(()=>{
   const started=performance.now()
   const delay=Math.min(48,4500/Math.max(1,parts.length))
   const timer=setInterval(()=>{
     const n=1+Math.floor((performance.now()-started)/delay)
     if(n>parts.length){clearInterval(timer);done.current()}
     else advance(n)
   },32)
   return ()=>clearInterval(timer)
 },[text])
 useLayoutEffect(()=>{
   const feed=end.current.closest('.feed')
   const gap=end.current.getBoundingClientRect().bottom-feed.getBoundingClientRect().bottom
   if(gap>0&&gap<60)feed.scrollTop+=gap+8
 },[count])
 return <><p className="typing" aria-label={text}><span aria-hidden="true">{parts.slice(0,count).join('')}</span><span ref={end} className="caret"/></p>
   <button className="skip" onClick={finish}>Show full answer <Icon name="arrow"/></button></>
}
