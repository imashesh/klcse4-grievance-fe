import GrievanceCard from "./GrievanceCard";
import { useState, useEffect, useCallback } from "react";
import { ClipboardList, Clock, CheckCircle2, Inbox, AlertTriangle, Trash2, LayoutDashboard, ArrowRight, RefreshCw, UserRound, CalendarDays, FileText } from "lucide-react";
import { STAGE_META } from "../constants";
import { getApproverQueue, getAllGrievances, actOnGrievance as actAPI } from "../api";
import StatusBadge from "./StatusBadge";
import GrievanceDetailModal from "./GrievanceDetailModal";
import { PermanentDeleteGrievanceModal } from "./AdminDashboard";

function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function ApproverDashboard({ user, stage, canReject, showToast, canPermanentlyDelete = false, view = "home", navigate }) {
  const subtab = view === "closed" && !canPermanentlyDelete ? "home" : view;
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => { setPage(0); setSearch(""); }, [view]);
  const [allGrievances, setAllGrievances] = useState([]);
  const [closedGrievances, setClosedGrievances] = useState([]);
  const [selected, setSelected] = useState(null);
  const [decision, setDecision] = useState(null);
  const [deletingGrievance, setDeletingGrievance] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await getApproverQueue(
        stage,
        user.role,
        user.loginId,
        user.batch || null,
        user.categories || null
      );
      setAllGrievances(data);
      if (canPermanentlyDelete) {
        const register = await getAllGrievances();
        setClosedGrievances(register.filter(g => ["resolved", "rejected"].includes(String(g.status || "").trim().toLowerCase())));
      }
    } catch (err) {
      setLoadError(true);
      console.error("Failed to load queue", err);
    } finally {
      setLoading(false);
    }
  }, [stage, user, canPermanentlyDelete]);

  useEffect(() => { load(); }, [load]);

  const own = g => String(g.facultyId) === String(user.loginId);
  const assignedCategory = g => String(user.categories || "").split(",").some(c => c.trim().toLowerCase() === String(g.category || "").trim().toLowerCase());
  const actionable = g => g.status === "Pending" && ((g.currentStage === "faculty" && own(g)) || (g.currentStage === stage && stage !== "faculty" && (stage !== "deputy_hod" || assignedCategory(g)) && (stage !== "coordinator" || g.batch === user.batch)));
  const pending = allGrievances.filter(actionable);
  const ownPending = pending.filter(g => g.currentStage === "faculty").length;
  const acted = allGrievances.filter(g =>
    (g.history || []).some(h => String(h.actorId) === String(user.loginId))
  );
  const forwarded = allGrievances.filter(g => (g.history || []).some(h => String(h.actorId) === String(user.loginId) && (h.stage === stage || h.stage === "faculty") && h.action === "approved"));
  const resolved = allGrievances.filter(g => g.status === "Resolved");
  const list = subtab === "forwarded" ? forwarded : subtab === "resolved" ? resolved : subtab === "pending" ? pending : subtab === "closed" ? closedGrievances : subtab === "scope" ? allGrievances : acted;
  const filtered = list.filter(g => [g.refNo,g.studentName,g.studentId,g.typeLabel,g.batch,g.status].some(v => String(v ?? "").toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  const counsellor = stage === "faculty";
  const coordinator = stage === "coordinator";
  const deputy = stage === "deputy_hod";
  const singleCard = counsellor || coordinator || deputy || stage === "hod";
  const pageSize = singleCard ? 1 : 6;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page,pageCount-1);
  useEffect(() => { if (page !== currentPage) setPage(currentPage); }, [page, currentPage]);
  const go = v => navigate(v === "home" ? "/dashboard" : `/dashboard/${v}`);
  const metric = n => loading || loadError ? "—" : n;

  async function handleAct(grievanceId, action, remarks) {
    try {
      await actAPI(grievanceId, action, remarks, user.loginId, user.name, allGrievances.find(g => g.id === grievanceId)?.currentStage);
      const msg = action === "rejected" ? "Grievance rejected."
        : action === "resolved" ? "Grievance marked resolved."
        : "Grievance forwarded.";
      showToast(msg);
      await load();
      return true;
    } catch (err) {
      console.error("Action failed", err);
      showToast("Action failed. Please try again.", "error");
      return false;
    }
  }

  function handleDeleted() {
    const deletedId = deletingGrievance?.id;
    setAllGrievances(prev => prev.filter(g => g.id !== deletedId));
    setClosedGrievances(prev => prev.filter(g => g.id !== deletedId));
    setSelected(null);
    setDeletingGrievance(null);
    load();
  }

  return (
    <div className={`container dashboard-page approver-page ${singleCard ? "counsellor-review" : ""}`}>
      <div className="review-hero">
        <span className="review-hero-icon"><LayoutDashboard size={26}/></span>
        <div><span className="review-kicker">GRIEVANCE REVIEW WORKSPACE</span><h1>{subtab === "home" ? `${counsellor ? "Counsellor" : STAGE_META[stage]?.label} Dashboard` : ({pending:"Pending Action",history:"Action History",scope:"All Grievances",forwarded:"Forwarded Grievances",resolved:"Resolved Grievances",closed:"Closed Grievances"})[subtab]}</h1><p>{user.name} · ID: {user.loginId}{user.batch ? ` · Batch: ${user.batch}` : ""}{stage === "faculty" ? " · Assigned students" : stage === "coordinator" ? " · Assigned batch" : " · All departmental grievances"}</p></div>
        <button className="review-refresh" onClick={load} disabled={loading}><RefreshCw size={16}/> Refresh</button>
      </div>
      {subtab === "home" && <>
        <div className="review-metrics">
          {[["pending","Awaiting Your Action",pending.length,Clock,"amber",stage === "faculty" ? "Cases currently awaiting your review" : `Counsellor: ${ownPending} · ${STAGE_META[stage]?.label}: ${pending.length-ownPending}`],["resolved","Resolved Grievances",resolved.length,CheckCircle2,"green","Resolved cases within your scope"],...(!singleCard ? [["scope","Total Grievances In Scope",allGrievances.length,Inbox,"blue","All grievances within your assigned scope"]] : []),...(true ? [["forwarded","Forwarded Grievances",forwarded.length,ArrowRight,"blue",stage === "hod" ? "Cases forwarded by you as Counsellor" : singleCard ? "Cases forwarded by you to next level" : "Cases forwarded by you"]] : [])].map(([v,label,count,Icon,color,desc]) => <button key={v} className={`review-metric review-${color}`} onClick={() => go(v)}><span className="review-metric-icon"><Icon size={24}/></span><strong>{metric(count)}</strong><b>{label}</b><small>{desc}</small><span className="review-metric-link">View grievances <ArrowRight size={16}/></span></button>)}
        </div>
        {loadError && <p role="alert">Unable to load review statistics. Please refresh.</p>}
      </>}
      {subtab !== "home" && <>
      <div className="review-toolbar"><input aria-label="Search grievances" placeholder="Search reference, student, batch or grievance type" value={search} onChange={e => {setSearch(e.target.value);setPage(0);}}/><span>{loading || loadError ? "—" : filtered.length} grievances</span>{singleCard && !loading && !loadError && filtered.length > 0 && <span>Showing {currentPage+1} of {filtered.length}</span>}</div>
      {loading ? (
        <div className="empty-state"><p>Loading…</p></div>
      ) : loadError ? (<p role="alert">Unable to load grievances. Please refresh.</p>) : filtered.length === 0 ? (
        <div className="review-empty">
          <div className="empty-icon-wrap"><ClipboardList size={36} /></div>
          <h3>{subtab === "pending" ? "Nothing pending" : subtab === "closed" ? "No resolved or rejected grievances" : subtab === "forwarded" ? "No forwarded grievances" : subtab === "resolved" ? "No resolved grievances" : subtab === "scope" ? "No grievances in scope" : "No actions taken yet"}</h3>
          <p>{subtab === "pending" ? "You're all caught up. New grievances reaching your stage will appear here." : "No matching records to display."}</p>
        </div>
      ) : (
        <div className="g-list dashboard-grievance-list">
          {filtered.slice(currentPage*pageSize,(currentPage+1)*pageSize).map(g => (
            <GrievanceCard key={g.id} g={g} actionable={actionable(g)} forwarded={forwarded.some(item=>item.id===g.id)} onDetails={()=>{setDecision(null);setSelected(g);}}>
              {actionable(g) && <>
                {stage !== "hod" && <button className="btn review-forward" onClick={()=>{setDecision("approved");setSelected(g);}}>Forward <ArrowRight size={15}/></button>}
                <button className="btn review-resolve" onClick={()=>{setDecision("resolved");setSelected(g);}}>Resolve <CheckCircle2 size={15}/></button>
              </>}
              {canPermanentlyDelete && ["resolved","rejected"].includes(String(g.status||"").toLowerCase()) && <button className="btn btn-ghost grievance-danger-action" onClick={()=>setDeletingGrievance(g)}><Trash2 size={16}/> Delete Grievance</button>}
              {!actionable(g) && <small>View only</small>}
            </GrievanceCard>
          ))}
        </div>
      )}

      {!loading && !loadError && pageCount > 1 && <div className="review-pagination"><button className="btn btn-sm" disabled={currentPage===0} onClick={() => setPage(currentPage-1)}>Previous</button>{singleCard ? Array.from({length:pageCount},(_,i)=>i).filter(i=>i===0 || i===pageCount-1 || Math.abs(i-currentPage)<=1).map((i,j,a)=><span key={i} className="counsellor-page-item">{j>0 && i-a[j-1]>1 && <span>…</span>}<button className={`btn btn-sm ${i===currentPage?"counsellor-page-active":""}`} aria-current={i===currentPage?"page":undefined} onClick={()=>setPage(i)}>{i+1}</button></span>) : <span>Page {currentPage+1} of {pageCount}</span>}<button className="btn btn-sm" disabled={currentPage+1>=pageCount} onClick={() => setPage(currentPage+1)}>Next</button></div>}
      </>}
      {selected && (
        <GrievanceDetailModal
          grievance={selected}
          onClose={() => setSelected(null)}
          actor={actionable(selected) ? { stage: selected.currentStage, resolveOnly: stage === "hod", forwardStage: stage === "coordinator" && selected.currentStage === "faculty" && selected.batch === user.batch ? "deputy_hod" : undefined } : null}
          initialDecision={decision}
          canReject={false}
          onAct={handleAct}
        />
      )}
      {canPermanentlyDelete && deletingGrievance && (
        <PermanentDeleteGrievanceModal
          key={deletingGrievance.id}
          grievance={deletingGrievance}
          adminLoginId={user.loginId}
          showToast={showToast}
          onClose={() => setDeletingGrievance(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
