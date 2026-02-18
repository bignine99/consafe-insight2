import React, { useState } from 'react';
const AP='0172',AK=process.env.ADMIN_API_KEY||'';
interface P{onConnect:(k:string)=>void}
export const ApiKeyModal:React.FC<P>=({onConnect})=>{
const[v,sv]=useState('');const[m,sm]=useState<'p'|'k'>('p');const[e,se]=useState('');const[ld,sld]=useState(false);
const go=async(ev:React.FormEvent)=>{ev.preventDefault();se('');if(!v.trim()){se('Enter value');return;}
sld(true);await new Promise(r=>setTimeout(r,500));
if(m==='p'){if(v===AP){localStorage.setItem('consafe_api_key',AK);onConnect(AK);}else{se('Wrong password');sld(false);}}
else{if(v.startsWith('AIza')&&v.length>20){localStorage.setItem('consafe_api_key',v);onConnect(v);}else{se('Invalid API key');sld(false);}}};
return(<div className="fixed inset-0 z-[9999] flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
<div className="w-full max-w-md mx-4 bg-slate-800/90 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl">
<div className="text-center mb-8"><div className="inline-flex w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 items-center justify-center mb-5 shadow-lg shadow-amber-500/30"><i className="fas fa-hard-hat text-4xl text-white"></i></div>
<h1 className="text-2xl font-black text-white mb-2">ConSafe Insight</h1>
<p className="text-slate-400 text-sm">Construction Site Safety AI</p></div>
<div className="flex gap-2 bg-black/20 rounded-2xl p-1.5 mb-6">
<button onClick={()=>{sm('p');se('');sv('');}} className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${m==='p'?'bg-gradient-to-r from-amber-400 to-amber-600 text-white shadow-lg':'text-slate-400'}`}><i className="fas fa-lock mr-2"></i>Admin Login</button>
<button onClick={()=>{sm('k');se('');sv('');}} className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${m==='k'?'bg-gradient-to-r from-amber-400 to-amber-600 text-white shadow-lg':'text-slate-400'}`}><i className="fas fa-key mr-2"></i>API Key</button></div>
<form onSubmit={go}>
<label className="block text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">{m==='p'?'Admin Password':'Gemini API Key'}</label>
<input type={m==='p'?'password':'text'} value={v} onChange={x=>sv(x.target.value)} placeholder={m==='p'?'Password':'AIza...'} autoFocus className="w-full px-5 py-4 bg-black/30 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none mb-4"/>
{e&&<div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mb-4 text-red-300 text-sm"><i className="fas fa-exclamation-circle mr-2"></i>{e}</div>}
<button type="submit" disabled={ld} className="w-full py-4 rounded-2xl font-bold text-white bg-gradient-to-r from-amber-400 to-amber-600 hover:shadow-lg disabled:opacity-60">{ld?'Connecting...':'Connect AI Engine'}</button>
</form>
<p className="text-slate-500 text-xs text-center mt-6"><i className="fas fa-lock mr-1"></i>API key stored in browser only</p>
</div></div>);};
