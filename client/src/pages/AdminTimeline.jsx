// client/src/pages/AdminTimeline.jsx
import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const WEEKS = [1, 2, 3, 4];

export default function AdminTimeline() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [entries, setEntries] = useState({ 1: null, 2: null, 3: null, 4: null });
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState({ task: "", question: "", deadline: "" });
  const [saving, setSaving]   = useState(false);
  const [msg, setMsg]         = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTimeline(); }, []);

  const fetchTimeline = async () => {
    try {
      const res = await api.get("/timeline/admin");
      const map = { 1: null, 2: null, 3: null, 4: null };
      (res.data.weeks || []).forEach(w => { map[w.week] = w; });
      setEntries(map);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (weekNo) => {
    setEditing(weekNo);
    const entry = entries[weekNo];
    setForm({
      task:     entry?.task     || "",
      question: entry?.question || "",
      deadline: entry?.deadline ? entry.deadline.slice(0, 10) : "",
    });
    setMsg("");
  };

  const cancelEdit = () => { setEditing(null); setForm({ task: "", question: "", deadline: "" }); };

  const saveWeek = async (weekNo) => {
    if (!form.task.trim()) { setMsg("Task cannot be empty"); return; }
    setSaving(true);
    try {
      await api.post("/timeline", { week: weekNo, task: form.task, question: form.question, deadline: form.deadline || null });
      setMsg(`✅ Week ${weekNo} saved!`);
      setEditing(null);
      fetchTimeline();
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const clearWeek = async (weekNo) => {
    if (!window.confirm(`Clear Week ${weekNo} task?`)) return;
    try {
      await api.delete(`/timeline/${weekNo}`);
      fetchTimeline();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>Intern<span>Hub</span></h2>
          <p style={{ color:"rgba(255,255,255,0.4)", fontSize:12, marginTop:4 }}>Admin Portal</p>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-tab">Navigation</div>
          <a onClick={() => navigate("/admin/dashboard")} style={{ cursor:"pointer" }}>
            <span>👥</span><span>All Interns</span>
          </a>
          <a className="active" style={{ cursor:"pointer" }}>
            <span>📅</span><span>Timeline</span>
          </a>
          <div className="sidebar-tab" style={{ marginTop:"auto" }}>Account</div>
          <p style={{ fontSize:12, color:"rgba(255,255,255,0.45)", padding:"0 14px 8px" }}>{user?.employeeId}</p>
          <button onClick={() => { logout(); navigate("/admin-login"); }}>
            <span>🚪</span><span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Main */}
      <div className="main-content">
        <div className="page-header">
          <h1>📅 Timeline Manager</h1>
          <p>
            Domain: <strong style={{ color:"var(--brand-600)" }}>{user?.domain}</strong> — set tasks and deadlines for each week. All interns in your domain will see these.
          </p>
        </div>

        {msg && (
          <div style={{ marginBottom:16, padding:"10px 16px", borderRadius:"var(--radius-sm)",
            background:"#EEF0FF", border:"1px solid #C7D2FE", color:"var(--brand-700)", fontSize:14, fontWeight:500 }}>
            {msg}
          </div>
        )}

        <div style={{ display:"flex", flexDirection:"column", gap:16, maxWidth:760 }}>
          {WEEKS.map(weekNo => {
            const entry = entries[weekNo];
            const isEditingThis = editing === weekNo;

            return (
              <div key={weekNo} className="card" style={{ padding:0, overflow:"hidden" }}>
                {/* Header */}
                <div style={{
                  display:"flex", alignItems:"center", justifyContent:"space-between",
                  padding:"16px 20px",
                  background: entry ? "#F7F7FF" : "#FAFAFD",
                  borderBottom:"1px solid var(--border)"
                }}>
                  <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <span className="week-num" style={{ background: entry ? undefined : "#D3D6E0" }}>
                      {weekNo}
                    </span>
                    <span style={{ fontWeight:700, color:"var(--ink)", fontSize:15 }}>Week {weekNo}</span>
                    {entry ? (
                      <span className="badge badge-completed">Task Set ✓</span>
                    ) : (
                      <span className="badge badge-pending">Not Set</span>
                    )}
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    {!isEditingThis && (
                      <button className="btn btn-blue btn-sm" onClick={() => startEdit(weekNo)}>
                        {entry ? "Edit" : "Set Task"}
                      </button>
                    )}
                    {entry && !isEditingThis && (
                      <button className="btn btn-sm" style={{ background:"var(--red-bg)", color:"var(--red)" }}
                        onClick={() => clearWeek(weekNo)}>
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div style={{ padding:"18px 20px" }}>
                  {isEditingThis ? (
                    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                      <div>
                        <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:5 }}>
                          Task / Assignment <span style={{ color:"var(--red)" }}>*</span>
                        </label>
                        <input className="input-field" type="text" value={form.task}
                          onChange={e => setForm(f => ({ ...f, task: e.target.value }))}
                          placeholder="e.g. Complete module 1 quiz" />
                      </div>
                      <div>
                        <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:5 }}>Question (optional)</label>
                        <textarea className="input-field" value={form.question}
                          onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                          placeholder="e.g. What did you learn this week?" rows={2} style={{ resize:"none" }} />
                      </div>
                      <div>
                        <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:5 }}>Deadline Date (optional)</label>
                        <input className="input-field" type="date" value={form.deadline}
                          onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                          style={{ width:"auto" }} />
                      </div>
                      <div style={{ display:"flex", gap:8 }}>
                        <button className="btn btn-blue" onClick={() => saveWeek(weekNo)} disabled={saving}>
                          {saving ? "Saving..." : "Save"}
                        </button>
                        <button className="btn btn-outline" onClick={cancelEdit}>Cancel</button>
                      </div>
                    </div>
                  ) : entry ? (
                    <div>
                      <p style={{ margin:"0 0 6px", fontSize:14, color:"var(--ink)" }}>
                        <span style={{ color:"var(--muted-soft)", fontSize:11, textTransform:"uppercase", fontWeight:700 }}>Task: </span>
                        {entry.task}
                      </p>
                      {entry.question && (
                        <p style={{ margin:"0 0 6px", fontSize:14, color:"#374151" }}>
                          <span style={{ color:"var(--muted-soft)", fontSize:11, textTransform:"uppercase", fontWeight:700 }}>Question: </span>
                          {entry.question}
                        </p>
                      )}
                      {entry.deadline && (
                        <p style={{ margin:"0 0 6px", fontSize:13, color:"var(--yellow)", fontWeight:600 }}>
                          📅 Deadline: {new Date(entry.deadline).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })}
                        </p>
                      )}
                      <p style={{ margin:0, fontSize:11, color:"var(--muted-soft)" }}>
                        Updated: {new Date(entry.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ) : (
                    <div className="empty-state" style={{ display:"flex", alignItems:"center", gap:12, padding:"6px 0", textAlign:"left" }}>
                      <span style={{ fontSize:22 }}>⏳</span>
                      <p style={{ margin:0, fontSize:14 }}>
                        No task set yet. Click <strong style={{ color:"var(--brand-600)" }}>"Set Task"</strong> to assign one to your interns.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}