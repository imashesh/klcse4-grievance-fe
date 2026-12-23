import { useState } from "react";
import { LogOut, LayoutDashboard, ShieldCheck, UserRound, FileText, Plus, Clock, ClipboardList, Inbox, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";
import { ROLE_LABELS } from "../constants";
import StudentDashboard from "./StudentDashboard";
import ApproverDashboard from "./ApproverDashboard";
import AdminDashboard from "./AdminDashboard";

export default function Shell({ currentUser, onLogout, showToast, navigate, currentPath }) {
  const [workspace, setWorkspace] = useState("admin");
  // The server re-verifies account credentials and the deletion key before any deletion.
  // Do not hide the control because a previously saved login profile lacks adminAccess.
  const isDualRole = String(currentUser.loginId).trim() === "4868" && (currentUser.role === "deputy_hod" || currentUser.role === "admin");
  const hasAdminAccess = isDualRole && currentUser.adminAccess === true;
  const hasDeputyAccess = currentUser.role === "deputy_hod" || (isDualRole && currentUser.deputyHodProfile?.role === "deputy_hod");
  const deputyUser = currentUser.role === "deputy_hod" ? currentUser : currentUser.deputyHodProfile;
  const showBoth = hasAdminAccess && hasDeputyAccess;
  const adminVisible = hasAdminAccess && (!showBoth || workspace === "admin");
  const adminView = ({"/dashboard/register":"register","/dashboard/downloads":"downloads","/dashboard/delete":"delete","/dashboard/users":"users","/dashboard/audit":"audit"})[currentPath] || "overview";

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
              {showBoth ? "Admin · Deputy HOD" : ROLE_LABELS[currentUser.role]}
              {currentUser.batch ? ` · ${currentUser.batch}` : ""}
              {currentUser.categories ? ` · ${currentUser.categories}` : ""}
            </span>
          </div>
          <button className="logout-btn" onClick={onLogout}><LogOut size={14}/> Sign Out</button>
        </div>
      </div>

      <div className="reference-workspace-layout">
        <aside className={`reference-sidebar ${reviewVisible ? "review-sidebar" : ""} ${showBoth ? "dual-role-sidebar" : ""}`} aria-label="Portal navigation">
          <div className="reference-sidebar-brand"><img src="/kl_logo.svg" alt="KL"/><div><strong>KL CSE-4</strong><small>GRIEVANCE PORTAL</small></div></div>
          <div className="reference-sidebar-label">{showBoth ? "WORKSPACE" : reviewVisible ? ({faculty:"COUNSELLOR WORKSPACE",coordinator:"YEAR COORDINATOR WORKSPACE",deputy_hod:"DEPUTY HOD WORKSPACE",hod:"HOD WORKSPACE"})[showBoth ? "deputy_hod" : currentUser.role] : "WORKSPACE"}</div>
          {currentUser.role === "student" ? <>
            {[
              {path:"/dashboard", label:"Dashboard", Icon:LayoutDashboard},
              {path:"/dashboard/grievances", label:"My Grievances", Icon:FileText},
              {path:"/dashboard/new", label:"File New Grievance", Icon:Plus}
            ].map(({path,label,Icon}) => <button key={path} className={`reference-sidebar-link ${currentPath === path ? "active" : ""}`} aria-current={currentPath === path ? "page" : undefined} onClick={() => navigate(path)}><Icon size={17}/>{label}</button>)}
          </> : null}
          {(reviewRole || hasDeputyAccess) && <>
            {showBoth && <button className={`reference-sidebar-link workspace-heading ${reviewVisible ? "active" : ""}`} onClick={() => {setWorkspace("deputy_hod");navigate("/dashboard");}}><LayoutDashboard size={17}/> Deputy HOD</button>}
            {[[ "home","Dashboard",LayoutDashboard],["scope","All Grievances",Inbox],["pending","Pending Action",Clock],["forwarded","Forwarded Grievances",ArrowRight],["resolved","Resolved Grievances",CheckCircle2]].map(([view,label,Icon]) => <button key={view} className={`reference-sidebar-link ${showBoth ? "workspace-child" : ""} ${reviewVisible && reviewView === view ? "active" : ""}`} aria-current={reviewVisible && reviewView === view ? "page" : undefined} onClick={() => {if(showBoth)setWorkspace("deputy_hod");navigate(view === "home" ? "/dashboard" : `/dashboard/${view}`);}}><Icon size={17}/>{label}</button>)}
          </>}
          {hasAdminAccess && <>
            {showBoth && <div className="workspace-divider" aria-hidden="true"/>}
            <button className={`reference-sidebar-link workspace-heading ${adminVisible ? "active" : ""}`} onClick={() => {setWorkspace("admin");navigate("/dashboard");}}><ShieldCheck size={17}/> Admin</button>
            {[[ "overview","Dashboard",LayoutDashboard],["register","All Grievances",Inbox],["downloads","Download Grievances",FileText],["delete","Delete Grievances",Trash2],["users","User Management",UserRound],["audit","Deletion Audit History",ClipboardList]].map(([view,label,Icon]) => <button key={view} className={`reference-sidebar-link workspace-child ${adminVisible && adminView === view ? "active" : ""}`} onClick={() => {setWorkspace("admin");navigate(view === "overview" ? "/dashboard" : `/dashboard/${view}`);}}><Icon size={17}/>{label}</button>)}
          </>}
          {!showBoth && !reviewVisible && currentUser.role !== "student" && (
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
        <ApproverDashboard user={deputyUser} stage="deputy_hod" canReject={true} showToast={showToast} canPermanentlyDelete={false} view={reviewView} navigate={navigate} />
      )}
      {currentUser.role === "hod" && (
        <ApproverDashboard user={currentUser} stage="hod" canReject={true} showToast={showToast} view={reviewView} navigate={navigate} />
      )}
      {hasAdminAccess && (!showBoth || workspace === "admin") && (
        <AdminDashboard user={currentUser} showToast={showToast} tab={adminView} navigate={navigate} />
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
