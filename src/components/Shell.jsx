import { useState } from "react";
import { LogOut, LayoutDashboard, ShieldCheck, UserRound, FileText, Plus, Clock, ClipboardList, Inbox, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";
import { ROLE_LABELS } from "../constants";
import StudentDashboard from "./StudentDashboard";
import ApproverDashboard from "./ApproverDashboard";
import AdminDashboard from "./AdminDashboard";

export default function Shell({ currentUser, onLogout, showToast, navigate, currentPath }) {
  const [workspace, setWorkspace] = useState("deputy_hod");
  // The server re-verifies account credentials and the deletion key before any deletion.
  // Do not hide the control because a previously saved login profile lacks adminAccess.
  const isDualRole = String(currentUser.loginId).trim() === "4868" && (currentUser.role === "deputy_hod" || currentUser.role === "admin");
  const hasAdminAccess = currentUser.role === "admin" || isDualRole;
  const hasDeputyAccess = currentUser.role === "deputy_hod" || (isDualRole && currentUser.deputyHodProfile?.role === "deputy_hod");
  const deputyUser = currentUser.role === "deputy_hod" ? currentUser : currentUser.deputyHodProfile;
  const showBoth = hasAdminAccess && hasDeputyAccess;

  const reviewRole = ["faculty","coordinator","deputy_hod","hod"].includes(currentUser.role) || hasDeputyAccess;
  const reviewVisible = reviewRole && (!showBoth || workspace === "deputy_hod");
  const reviewView = ["/dashboard/pending","/dashboard/history","/dashboard/scope","/dashboard/closed","/dashboard/forwarded","/dashboard/resolved"].includes(currentPath) ? currentPath.split("/").pop() : "home";
  return (
    <div className="shell reference-shell">
      <div className="topbar reference-topbar">
        <div className="topbar-left">
          <div className="topbar-badge"><img src="/kl_logo.svg" alt="KL" className="topbar-logo"/></div>
          <div>
            <div className="topbar-title">CSE-4 Student Grievance Portal</div>
            <div className="topbar-sub">Department of Computer Science &amp; Engineering</div>
          </div>
        </div>
        <div className="topbar-right">
          <div className="who">
            <b>{currentUser.name}</b>
            <span>
              {ROLE_LABELS[currentUser.role]}
              {currentUser.batch ? ` · ${currentUser.batch}` : ""}
              {currentUser.categories ? ` · ${currentUser.categories}` : ""}
            </span>
          </div>
          <button className="logout-btn" onClick={onLogout}><LogOut size={14}/> Sign Out</button>
        </div>
      </div>

      <div className="reference-workspace-layout">
        <aside className={`reference-sidebar ${reviewVisible ? "review-sidebar" : ""}`} aria-label="Portal navigation">
          <div className="reference-sidebar-brand"><img src="/kl_logo.svg" alt="KL"/><div><strong>KL CSE-4</strong><small>GRIEVANCE PORTAL</small></div></div>
          <div className="reference-sidebar-label">{reviewVisible ? ({faculty:"COUNSELLOR WORKSPACE",coordinator:"YEAR COORDINATOR WORKSPACE",deputy_hod:"DEPUTY HOD WORKSPACE",hod:"HOD WORKSPACE"})[showBoth ? "deputy_hod" : currentUser.role] : "WORKSPACE"}</div>
          {currentUser.role === "student" ? <>
            {[
              {path:"/dashboard", label:"Dashboard", Icon:LayoutDashboard},
              {path:"/dashboard/grievances", label:"My Grievances", Icon:FileText},
              {path:"/dashboard/new", label:"File New Grievance", Icon:Plus}
            ].map(({path,label,Icon}) => <button key={path} className={`reference-sidebar-link ${currentPath === path ? "active" : ""}`} aria-current={currentPath === path ? "page" : undefined} onClick={() => navigate(path)}><Icon size={17}/>{label}</button>)}
          </> : showBoth ? <>
            <button className={`reference-sidebar-link ${workspace === "deputy_hod" ? "active" : ""}`} onClick={() => setWorkspace("deputy_hod")}><LayoutDashboard size={17}/> Deputy HOD</button>
            <button className={`reference-sidebar-link ${workspace === "admin" ? "active" : ""}`} onClick={() => setWorkspace("admin")}><ShieldCheck size={17}/> Administration</button>
          </> : reviewRole ? null : <div className="reference-sidebar-link active"><LayoutDashboard size={17}/> {ROLE_LABELS[currentUser.role] || "Dashboard"}</div>}
          {reviewVisible && <>
            {[[ "home","Dashboard",LayoutDashboard],["scope","All Grievances",Inbox],["pending","Pending Action",Clock],...(currentUser.role !== "hod" ? [["forwarded","Forwarded Grievances",ArrowRight]] : []),["resolved","Resolved Grievances",CheckCircle2],...(isDualRole ? [["closed","Closed Grievances",Trash2]] : [])].map(([view,label,Icon]) => <button key={view} className={`reference-sidebar-link ${reviewView === view ? "active" : ""}`} aria-current={reviewView === view ? "page" : undefined} onClick={() => navigate(view === "home" ? "/dashboard" : `/dashboard/${view}`)}><Icon size={17}/>{label}</button>)}
          </>}
          {!reviewVisible && currentUser.role !== "student" && (
          <div className="reference-sidebar-profile"><span><UserRound size={18}/></span><div><strong>{currentUser.name}</strong><small>ID: {currentUser.loginId}</small></div><button type="button" onClick={onLogout} title="Sign out" aria-label="Sign out"><LogOut size={16}/></button></div>
          )}
        </aside>
        <div className="reference-workspace-main">
      {currentUser.role === "student" && (
        <StudentDashboard user={currentUser} showToast={showToast} navigate={navigate} currentPath={currentPath} />
      )}
      {currentUser.role === "faculty" && (
        <ApproverDashboard user={currentUser} stage="faculty" canReject={false} showToast={showToast} view={reviewView} navigate={navigate} />
      )}
      {currentUser.role === "coordinator" && (
        <ApproverDashboard user={currentUser} stage="coordinator" canReject={false} showToast={showToast} view={reviewView} navigate={navigate} />
      )}
      {hasDeputyAccess && (!showBoth || workspace === "deputy_hod") && (
        <ApproverDashboard user={deputyUser} stage="deputy_hod" canReject={true} showToast={showToast} canPermanentlyDelete={isDualRole} view={reviewView} navigate={navigate} />
      )}
      {currentUser.role === "hod" && (
        <ApproverDashboard user={currentUser} stage="hod" canReject={true} showToast={showToast} view={reviewView} navigate={navigate} />
      )}
      {hasAdminAccess && (!showBoth || workspace === "admin") && (
        <AdminDashboard user={currentUser} showToast={showToast} />
      )}

        </div>
      </div>
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <img src="/kl_logo.svg" alt="KL" style={{width:20, height:20, borderRadius:4}}/>
            <span>CSE-4 Student Grievance Portal</span>
          </div>
          <div className="footer-info">
            <span>Department of Computer Science & Engineering</span>
            <span className="footer-sep">·</span>
            <span>KL University</span>
            <span className="footer-sep">·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
