import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#8b5cf6";
const ABI = [
  { name:"propose", type:"function", stateMutability:"nonpayable", inputs:[{name:"title",type:"string"},{name:"desc",type:"string"},{name:"duration",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"vote", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"},{name:"support",type:"bool"}], outputs:[] },
  { name:"getProposal", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{components:[{name:"proposer",type:"address"},{name:"title",type:"string"},{name:"desc",type:"string"},{name:"yea",type:"uint256"},{name:"nay",type:"uint256"},{name:"endAt",type:"uint256"}],type:"tuple"}] },
  { name:"totalProposals", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:(c:string)=>({background:c,color:"#000",border:"none",borderRadius:8,padding:"8px 16px",fontWeight:700,cursor:"pointer",fontSize:13,marginRight:8}),
};
function ProposalCard({id}:{id:bigint}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getProposal",args:[id]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const p=data as {proposer:string;title:string;desc:string;yea:bigint;nay:bigint;endAt:bigint};
  const ended=Date.now()/1000>=Number(p.endAt);
  const total=Number(p.yea)+Number(p.nay);
  const yeaPct=total>0?Math.round(Number(p.yea)*100/total):0;
  return(<div style={s.card}>
    <div style={{fontWeight:700,marginBottom:4}}>🗳️ {p.title}</div>
    <div style={{fontSize:12,color:"#64748b",marginBottom:8}}>{p.desc}</div>
    <div style={{display:"flex",gap:16,marginBottom:10,fontSize:13}}>
      <span style={{color:"#4ade80"}}>✅ {p.yea.toString()} ({yeaPct}%)</span>
      <span style={{color:"#f87171"}}>❌ {p.nay.toString()}</span>
      <span style={{color:ended?"#64748b":ACCENT}}>{ended?"Ended":"Live"}</span>
    </div>
    {!ended&&<>
      <button style={s.btn("#4ade80")} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"vote",args:[id,true]})} disabled={isPending||isLoading}>{isPending||isLoading?"...":"Vote Yes"}</button>
      <button style={s.btn("#f87171")} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"vote",args:[id,false]})} disabled={isPending||isLoading}>{isPending||isLoading?"...":"Vote No"}</button>
    </>}
  </div>);
}
export default function App(){
  const {isConnected}=useAccount();
  const [tab,setTab]=useState<"browse"|"propose">("browse");
  const [form,setForm]=useState({title:"",desc:"",days:"3"});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalProposals"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const allIds=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>🗳️ BoltVote</div><div style={{fontSize:13,color:"#64748b"}}>On-chain DAO voting • {total?.toString()??0} proposals</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to vote or propose</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="browse")} onClick={()=>setTab("browse")}>Proposals</button>
      <button style={s.tab(tab==="propose")} onClick={()=>setTab("propose")}>New Proposal</button>
    </div>
    {tab==="browse"&&<div>{allIds.length?[...allIds].reverse().map(id=><ProposalCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No proposals yet</div>}</div>}
    {tab==="propose"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Create Proposal</div>
      <label style={s.label}>Title</label><input style={s.input} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Proposal title..."/>
      <label style={s.label}>Description</label><input style={s.input} value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} placeholder="What are you proposing?"/>
      <label style={s.label}>Duration (days)</label><input type="number" style={s.input} value={form.days} onChange={e=>setForm({...form,days:e.target.value})} min="1"/>
      <button style={{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading}
        onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"propose",args:[form.title,form.desc,BigInt(Number(form.days)*86400)]})}>
        {isPending||isLoading?"Submitting...":"Submit Proposal 🗳️"}
      </button>
    </div>}
    </>)}
  </div>);
}