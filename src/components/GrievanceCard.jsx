import { Clock, CheckCircle2, ArrowRight, UserRound, XCircle, Eye } from "lucide-react";
import { STAGE_META } from "../constants";
import "./GrievanceCard.css";
const stages=["faculty","coordinator","deputy_hod","hod"];
const labels=["Counsellor","Year Coordinator","Deputy HOD","HOD"];
export default function GrievanceCard({g, actionable=false, forwarded=false, administrative=false, children, onDetails}) {
 const status=String(g.status||"").toLowerCase(), closed=["resolved","rejected"].includes(status);
 const history=Array.isArray(g.history)?g.history:[];
 const tone=status==="resolved"?"green":status==="rejected"?"red":actionable||administrative&&status==="pending"?"amber":forwarded?"blue":"neutral";
 const Icon=tone==="green"?CheckCircle2:tone==="red"?XCircle:tone==="blue"?ArrowRight:tone==="amber"?Clock:Eye;
 const current=closed?"Closed":STAGE_META[g.currentStage]?.label||g.currentStage||"Unknown";
 const title=status==="resolved"?"Grievance successfully resolved":status==="rejected"?"Grievance rejected":actionable?"Awaiting your review":forwarded?"Forwarded · Under review":"Awaiting "+current;
 const last=history.filter(h=>h.action==="approved").at(-1);
 return <article className={"premium-grievance premium-"+tone}>
 <header className="premium-grievance-head"><div className="premium-ref"><span>{g.refNo}</span><span className="premium-status"><Icon size={16}/>{closed?g.status:forwarded&&!actionable?"Forwarded":g.status}</span></div><h2>{g.typeLabel}</h2><small>{g.category} · {g.createdAt?new Date(g.createdAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"Date unavailable"}</small></header>
 <div className="premium-grievance-body"><div className="premium-student"><span className="premium-avatar"><UserRound size={23}/></span><div><strong>{g.studentName}</strong><small>{g.studentId} · {g.batch}</small></div></div>
 <div className="premium-facts"><div><small>Grievance category</small><strong>{g.category||"—"}</strong></div><div><small>Current stage</small><strong>{current}</strong></div></div>
 <div><strong>Grievance description</strong><p className="premium-description">{String(g.description||"").slice(0,240)}{String(g.description||"").length>240?"…":""}</p></div>
 <div className="premium-progress"><strong>Grievance progress</strong><div className="premium-steps">{stages.map((stage,i)=>{const event=history.filter(h=>h.stage===stage).at(-1);const active=!closed&&g.currentStage===stage;return <div key={stage} className={"premium-step "+(event?"recorded":active?"current":"unrecorded")}><span>{event?<CheckCircle2 size={18}/>:i+1}</span><small>{labels[i]}</small><small>{event?(event.action==="resolved"?"Resolved":event.action==="rejected"?"Rejected":event.action==="approved"?"Forwarded":"Recorded"):active?"Current":closed?"Not recorded":"Not reached"}</small></div>})}</div></div>
 <div className="premium-notice"><Icon size={23}/><div><strong>{title}</strong><small>{closed?"No further review action required.":last?.actorName?"Last forwarded by "+last.actorName+" · Current stage: "+current:"Current stage: "+current}</small></div></div>
 <div className="premium-actions"><button type="button" className="btn btn-ghost" onClick={onDetails}><Eye size={16}/> View Details</button><div>{children||<small>View only</small>}</div></div></div></article>;
}
