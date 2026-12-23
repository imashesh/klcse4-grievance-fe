import { useState, useEffect, useCallback } from "react";
import { Plus, FileText, Upload, Clock, CheckCircle2, XCircle, AlertTriangle, BookOpen, HelpCircle, ArrowRight } from "lucide-react";
import { GRIEVANCE_TYPES, STAGE_META } from "../constants";
import { getMyGrievances, createGrievance } from "../api";
import StatusBadge from "./StatusBadge";
import GrievanceDetailModal from "./GrievanceDetailModal";

function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STUDENT_GRIEVANCE_TYPES = GRIEVANCE_TYPES.filter(t => t.key !== "DSC");

function NewGrievanceForm({ user, onSubmitted }) {
  const [type, setType] = useState(STUDENT_GRIEVANCE_TYPES[0].key);
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const ALLOWED_EXT = [".pdf", ".doc", ".docx"];

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const nameLower = file.name.toLowerCase();
    const extOk = ALLOWED_EXT.some(ext => nameLower.endsWith(ext));
    if (!extOk) {
      setFileError("Only PDF or DOCX files are allowed.");
      e.target.value = "";
      setAttachment(null);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setFileError("File too large — please attach something under 3MB.");
      e.target.value = "";
      return;
    }
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => setAttachment({ name: file.name, data: reader.result });
    reader.readAsDataURL(file);
  }

  async function submit() {
    if (!description.trim() || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    const meta = STUDENT_GRIEVANCE_TYPES.find(t => t.key === type);
    try {
      await createGrievance({
        studentId: user.loginId,
        studentName: user.name,
        batch: user.batch,
        facultyId: user.facultyId || null,
        type: meta.key,
        typeLabel: meta.label,
        category: meta.category,
        description: description.trim(),
        attachmentName: attachment?.name || null,
        attachmentData: attachment?.data || null,
      });
      onSubmitted();
    } catch (err) {
      setSubmitError("Unable to submit grievance. Please try again.");
      console.error("Failed to submit grievance", err);
    } finally {
      setSubmitting(false);
    }
  }

  const selectedMeta = STUDENT_GRIEVANCE_TYPES.find(t => t.key === type);

  return (
    <div className="form-card student-premium-form" style={{maxWidth:"100%"}}>
      <div className="field">
        <label htmlFor="grievance-type"><span className="student-field-number">01</span> Grievance Type</label>
        <select id="grievance-type" value={type} onChange={e => setType(e.target.value)}>
          {STUDENT_GRIEVANCE_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>
      <p className="student-route-note">
        Routes to: Faculty Mentor → Year Coordinator → Deputy HOD ({selectedMeta.category}) → HOD
      </p>
      <div className="field">
        <label htmlFor="grievance-description"><span className="student-field-number">02</span> Description</label>
        <textarea id="grievance-description" className="wide" placeholder="Describe your grievance in detail…" value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label><span className="student-field-number">03</span> Supporting document <small>(optional)</small></label>
        <label className="file-drop">
          <Upload size={16}/> {attachment ? attachment.name : "Click to attach a PDF or DOCX (max 3MB)"}
          <input type="file" accept=".pdf,.doc,.docx" style={{display:"none"}} onChange={handleFile} />
        </label>
        {fileError && <p style={{color:"var(--maroon)", fontSize:12, marginTop:6}}>{fileError}</p>}
      </div>
      {submitError && <p role="alert" className="student-submit-error">{submitError}</p>}
      <div className="student-form-footer"><span>Review your details before submitting.</span><button className="btn btn-brass" type="button" disabled={!description.trim() || submitting} onClick={submit}>
        <FileText size={15}/> {submitting ? "Submitting…" : "Submit Grievance"}
      </button></div>
    </div>
  );
}

export default function StudentDashboard({ user, showToast, navigate, currentPath }) {
  // Derive tab from URL path so back/forward arrows work
  const tab = currentPath === "/dashboard/new" ? "new" : currentPath === "/dashboard/grievances" ? "list" : "home";
  function setTab(t) {
    navigate(t === "new" ? "/dashboard/new" : t === "list" ? "/dashboard/grievances" : "/dashboard");
  }
  const [grievances, setGrievances] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await getMyGrievances(user.loginId);
      setGrievances(data);
    } catch (err) {
      setLoadError(true);
      console.error("Failed to load grievances", err);
    } finally {
      setLoading(false);
    }
  }, [user.loginId]);

  useEffect(() => { load(); }, [load]);

  const stats = {
    total: grievances.length,
    pending: grievances.filter(g => g.status === "Pending").length,
    resolved: grievances.filter(g => g.status === "Resolved").length,
    rejected: grievances.filter(g => g.status === "Rejected").length,
  };

  const filtered = grievances.filter(g => statusFilter === "All" || g.status === statusFilter).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  const pageSize = 3;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  return (
    <div className={`container student-home ${tab !== "home" ? "student-compact-page" : ""}`}>
      {tab === "home" && <>
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-banner-content">
          <h1>Welcome, {user.name}</h1>
          <p>Your personal workspace for submitting and tracking departmental grievances.</p>
          <div className="welcome-banner-meta">
            <span className="banner-pill">ID: {user.loginId}</span>
            <span className="banner-pill">Batch: {user.batch}</span>
          </div>
        </div>
        <button className="btn btn-brass" onClick={() => setTab("new")} style={{flexShrink:0}}><Plus size={16}/> File New Grievance</button>
      </div>

      {/* Stat Cards with Icons */}
      <div className="stat-row">
        <div className="stat-card stat-card-accent-blue">
          <div className="stat-card-icon"><FileText size={18}/></div>
          <div><div className="num">{loading || loadError ? "—" : stats.total}</div><div className="lbl">Total Filed</div></div>
        </div>
        <div className="stat-card stat-card-accent-amber">
          <div className="stat-card-icon"><Clock size={18}/></div>
          <div><div className="num">{loading || loadError ? "—" : stats.pending}</div><div className="lbl">In Progress</div></div>
        </div>
        <div className="stat-card stat-card-accent-green">
          <div className="stat-card-icon"><CheckCircle2 size={18}/></div>
          <div><div className="num">{loading || loadError ? "—" : stats.resolved}</div><div className="lbl">Resolved</div></div>
        </div>
        <div className="stat-card stat-card-accent-red">
          <div className="stat-card-icon"><XCircle size={18}/></div>
          <div><div className="num">{loading || loadError ? "—" : stats.rejected}</div><div className="lbl">Rejected</div></div>
        </div>
      </div>

      {loadError && <p role="alert">Unable to load grievance statistics. <button className="btn btn-sm" onClick={load}>Retry</button></p>}
      <div className="student-section-heading"><h2>Your workspace</h2><p>Choose an option to get started.</p></div>
      <div className="student-action-grid">
        <button className="student-action" onClick={() => setTab("list")}><span className="student-action-icon"><FileText size={24}/></span><span><strong>My Grievances</strong><small>View your submissions, current status and review history.</small></span><ArrowRight size={20}/></button>
        <button className="student-action" onClick={() => setTab("new")}><span className="student-action-icon student-action-gold"><Plus size={24}/></span><span><strong>File New Grievance</strong><small>Submit an issue to the department for review.</small></span><ArrowRight size={20}/></button>
      </div>
      </>}
      {tab !== "home" && <div className="student-page-hero"><span className="student-page-icon">{tab === "list" ? <FileText size={26}/> : <Plus size={26}/>}</span><div><span className="student-page-kicker">STUDENT WORKSPACE</span><h2>{tab === "list" ? "My Grievances" : "File New Grievance"}</h2><p>{tab === "list" ? "Your submitted grievances and their current status." : "Provide the details of your concern."}</p></div>{tab === "list" && <button className="btn btn-brass" onClick={() => setTab("new")}><Plus size={16}/> New Grievance</button>}</div>}
      {tab === "list" && !loading && !loadError && <div className="student-list-toolbar"><div className="student-filter-group">{[["All",stats.total],["Pending",stats.pending],["Resolved",stats.resolved],["Rejected",stats.rejected]].map(([status,count]) => <button key={status} type="button" aria-pressed={statusFilter === status} className={statusFilter === status ? "active" : ""} onClick={() => { setStatusFilter(status); setPage(0); }}>{status === "Pending" ? "In Progress" : status} <span>{count}</span></button>)}</div><button className="btn btn-sm" onClick={load}>Refresh</button></div>}

      {tab === "new" && (
        <NewGrievanceForm user={user} onSubmitted={() => {
          showToast("Grievance submitted successfully.");
          setTab("list");
          load();
        }} />
      )}

      {tab === "list" && (
        loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : loadError ? (
          <div role="alert">Unable to load grievances. <button className="btn btn-sm" onClick={load}>Retry</button></div>
        ) : grievances.filter(g => statusFilter === "All" || g.status === statusFilter).length === 0 ? (
          <p className="student-list-empty">No grievances to display.</p>
        ) : (
          <div className="g-list student-premium-list">
            {filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(g => (
              <div className="g-card" key={g.id} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(g); } }} onClick={() => setSelected(g)}>
                <div className="g-card-top">
                  <span className="g-ref">{g.refNo}</span>
                  <StatusBadge status={g.status} />
                </div>
                <div className="g-type">{g.typeLabel}</div>
                <div className="g-desc">{g.description.slice(0, 140)}{g.description.length > 140 ? "…" : ""}</div>
                <div className="g-meta">
                  <span>Filed {fmtDate(g.createdAt)}</span>
                  <span>Stage: {g.currentStage === "closed" ? "Closed" : STAGE_META[g.currentStage]?.label}</span><span className="student-view-details">View details <ArrowRight size={15}/></span>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "list" && !loading && !loadError && pageCount > 1 && <div className="student-pagination"><button className="btn btn-sm" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage + 1} of {pageCount}</span><button className="btn btn-sm" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</button></div>}
      {selected && <GrievanceDetailModal grievance={selected} onClose={() => setSelected(null)} actor={null} canReject={false} onAct={() => {}} />}
    </div>
  );
}
