import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const STATUS_COLORS = {
  Completed:     "#16a34a",
  "Not Completed": "#dc2626",
  "In Progress": "#d97706",
};
const BAR_COLORS = ["#7C3AED", "#4F46E5", "#16a34a", "#ea580c"];

// ── All logic unchanged from original ─────────────────────────────────────────
export default function AdminDashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [interns,   setInterns]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState("");
  const [activeTab, setActiveTab] = useState("OVERVIEW");

  useEffect(() => { fetchInterns(); }, []);

  const fetchInterns = async () => {
    try {
      setLoading(true);
      const res = await api.get("/admin/interns");
      setInterns(res.data.interns || res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load interns");
    } finally {
      setLoading(false);
    }
  };

  const completed    = interns.filter(i => i.aggregate === "Completed").length;
  const notCompleted = interns.filter(i => i.aggregate === "Not Completed").length;
  const inProgress   = interns.filter(i => i.aggregate === "In Progress").length;

  const pieData = [
    { name: "Completed",     value: completed },
    { name: "Not Completed", value: notCompleted },
  ].filter(d => d.value > 0);

  const weekMap = {};
  interns.forEach(intern => {
    const week = intern.currentWeek || intern.week || 1;
    const w = `Week ${week}`;
    weekMap[w] = (weekMap[w] || 0) + 1;
  });
  const weeklyData = Object.entries(weekMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, count]) => ({ week, Interns: count }));

  const filtered =
    activeTab === "COMPLETED"     ? interns.filter(i => i.aggregate === "Completed") :
    activeTab === "NOT_COMPLETED" ? interns.filter(i => i.aggregate === "Not Completed") :
    activeTab === "FEEDBACK"      ? interns.filter(i =>
        (i.questionFromIntern?.length || 0) > (i.answerFromAdmin?.length || 0)) :
    interns;

  const StatusBadge = ({ status }) => {
    const cls = status === "Completed" ? "badge-completed"
      : status === "Not Completed" ? "badge-not-completed"
      : "badge-in-progress";
    return <span className={`badge ${cls}`}>{status || "Not Completed"}</span>;
  };

  const SortIcon = ({ status }) => (
    <span style={{
      display:"inline-flex", alignItems:"center", justifyContent:"center",
      width:26, height:26, borderRadius:"50%", fontWeight:800, fontSize:14,
      background: status === "Completed" ? "var(--green-bg)" : "var(--red-bg)",
      color:      status === "Completed" ? "var(--green)" : "var(--red)",
    }}>
      {status === "Completed" ? "✓" : "✗"}
    </span>
  );
  // ── End of original logic ──────────────────────────────────────────────────

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading dashboard...</div>;

  /* ── SIDEBAR TAB CONFIG ── */
  const TABS = [
    { key:"OVERVIEW",      label:"All Interns",    icon:"👥" },
    { key:"COMPLETED",     label:"Completed",      icon:"✅" },
    { key:"NOT_COMPLETED", label:"Not Completed",  icon:"⏳" },
    { key:"FEEDBACK",      label:"Feedback",       icon:"💬" },
    { key:"TIMELINE",      label:"Timeline",       icon:"📅" },
    { key:"VIDEO_CALL",    label:"Video Call",     icon:"🎥" },
  ];

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>Intern<span>Hub</span></h2>
          <p style={{ color:"rgba(255,255,255,0.4)", fontSize:12, marginTop:4 }}>Admin Portal</p>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-tab">Menu</div>
          {TABS.map(t => (
            <a key={t.key}
              className={activeTab === t.key ? "active" : ""}
              style={{ cursor:"pointer" }}
              onClick={() => {
                if (t.key === "TIMELINE")   { navigate("/admin/timeline");   return; }
                if (t.key === "VIDEO_CALL") { navigate("/admin/video-call"); return; }
                setActiveTab(t.key);
              }}>
              <span>{t.icon}</span><span>{t.label}</span>
            </a>
          ))}
          <div className="sidebar-tab" style={{ marginTop:"auto" }}>Account</div>
          <button onClick={() => { logout(); navigate("/admin-login"); }}>
            <span>🚪</span><span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Main */}
      <div className="main-content">
        <div className="page-header" style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <h1>Admin Dashboard</h1>
            <p>🪪 {user?.employeeId} · {user?.domain}</p>
          </div>
        </div>

        {error && (
          <div style={{ background:"var(--red-bg)", color:"var(--red)", padding:"10px 16px",
            fontSize:13, borderRadius:"var(--radius-sm)", marginBottom:16, border:"1px solid #fecaca" }}>
            {error}
          </div>
        )}

        <div style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:20, alignItems:"start" }}>

          {/* Intern table */}
          <div className="card" style={{ padding:0, overflow:"hidden" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>LinkedIn</th>
                  <th>Verified</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th></th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty-state">No interns found.</div></td></tr>
                ) : filtered.map((intern) => (
                  <tr key={intern._id} className="clickable-row" onClick={() => navigate(`/admin/intern/${intern._id}`)}>
                    <td style={{ fontWeight:700, color:"var(--ink)" }}>{intern.name}</td>
                    <td style={{ color:"var(--muted)", fontSize:12.5 }}>{intern.email}</td>
                    <td>
                      {intern.linkedinUrl ? (
                        <a href={intern.linkedinUrl} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{ color:"var(--brand-600)", fontSize:12.5, fontWeight:600 }}>
                          View Profile ↗
                        </a>
                      ) : (
                        <span style={{ color:"var(--muted-soft)", fontSize:12.5 }}>—</span>
                      )}
                    </td>
                    <td>
                      {intern.isEmailVerified ? (
                        <span className="badge badge-completed">✅ Verified</span>
                      ) : (
                        <span className="badge badge-not-completed">❌ Not Verified</span>
                      )}
                    </td>
                    <td style={{ color:"var(--muted)", fontSize:12.5 }}>
                      {intern.createdAt ? new Date(intern.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td><StatusBadge status={intern.aggregate || "Not Completed"} /></td>
                    <td><SortIcon status={intern.aggregate || "Not Completed"} /></td>
                    <td>
                      <button className="btn btn-blue btn-sm"
                        onClick={e => { e.stopPropagation(); navigate(`/admin/intern/${intern._id}`); }}>
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Right charts panel */}
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div className="card">
              <div className="card-header"><h3>Overall Completion</h3></div>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={62} innerRadius={32} dataKey="value">
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={STATUS_COLORS[entry.name] || "#94a3b8"} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, n) => [`${v} interns`, n]} />
                    <Legend iconType="circle" iconSize={8}
                      formatter={v => <span style={{ fontSize:11, color:"var(--muted)" }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="empty-state">No data yet</p>
              )}
            </div>

            <div className="card">
              <div className="card-header"><h3>Weekly Progress</h3></div>
              {weeklyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={weeklyData} barSize={22}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F2F8" />
                    <XAxis dataKey="week" tick={{ fontSize:10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize:10 }} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="Interns" radius={[6,6,0,0]}>
                      {weeklyData.map((_, i) => (
                        <Cell key={i} fill={BAR_COLORS[i % 4]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="empty-state">No data yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}