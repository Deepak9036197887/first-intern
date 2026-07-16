// client/src/pages/CertificatePage.jsx
import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const WEEKS = [1, 2, 3, 4];
const PIE_COLORS = ["#4F46E5", "#ECEEF3"];

export default function CertificatePage() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [intern, setIntern]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api.get("/intern/me")
      .then(res => setIntern(res.data.intern || res.data))
      .catch(() => { logout(); navigate("/signin"); })
      .finally(() => setLoading(false));
  }, []);

  const submissions    = intern?.submissions || [];
  const completedWeeks = submissions.filter(s => s.fileName || s.originalName).map(s => s.week);
  const completedCount = completedWeeks.length;
  const allDone        = completedCount === 4;

  const pieData = [
    { name: "Completed", value: completedCount },
    { name: "Remaining", value: 4 - completedCount },
  ];

  const MENU = [
    { label: "Dashboard",    icon: "🏠", path: "/dashboard" },
    { label: "Upload File",  icon: "📁", path: "/upload" },
    { label: "Question Box", icon: "💬", path: "/questions" },
    { label: "Feedback",     icon: "⭐", path: "/feedback" },
    { label: "Certificate",  icon: "🏆", path: "/certificate" },
  ];

  const handleDownload = () => {
    if (!allDone) return;
    setDownloading(true);
    const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    const certHTML = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Certificate - ${intern?.name}</title>
<style>
  body { margin:0; display:flex; justify-content:center; align-items:center; min-height:100vh; background:#f8f8f8; font-family:Georgia,serif; }
  .cert { width:780px; padding:50px 60px; background:white; border:12px double #b8860b; text-align:center; box-shadow:0 4px 30px rgba(0,0,0,0.15); }
  h1 { font-size:42px; color:#1e3a5f; letter-spacing:6px; margin-bottom:4px; }
  .sub { font-size:13px; letter-spacing:8px; color:#888; text-transform:uppercase; margin-bottom:30px; }
  .presented { font-size:15px; color:#555; margin-bottom:8px; }
  .name { font-size:48px; color:#1e3a5f; border-bottom:2px solid #b8860b; display:inline-block; padding-bottom:8px; margin-bottom:20px; }
  .desc { font-size:14px; color:#555; line-height:1.8; max-width:520px; margin:0 auto 24px; }
  .badge { background:#1e3a5f; color:white; padding:6px 24px; border-radius:30px; font-size:13px; font-weight:bold; letter-spacing:2px; display:inline-block; margin-bottom:30px; }
  .footer { display:flex; justify-content:space-between; margin-top:10px; }
  .footer-line { width:120px; height:2px; background:#b8860b; margin:6px auto 4px; }
  .footer-label { font-size:11px; color:#888; }
</style></head>
<body><div class="cert">
  <h1>CERTIFICATE</h1>
  <p class="sub">of completion</p>
  <p class="presented">This certificate is presented to</p>
  <div class="name">${intern?.name?.toUpperCase()}</div>
  <p class="desc">For successfully completing all 4 weeks of the<br><strong>InternHub Internship Program</strong><br>with dedication and commitment.</p>
  <div class="badge">${intern?.domain?.toUpperCase()} DOMAIN</div>
  <div class="footer">
    <div><p style="font-size:14px;font-weight:bold;margin:0">${today}</p><div class="footer-line"></div><p class="footer-label">Completion Date</p></div>
    <div style="font-size:48px">🏆</div>
    <div><p style="font-size:14px;font-weight:bold;margin:0">${intern?.employeeId || "InternHub"}</p><div class="footer-line"></div><p class="footer-label">Employee ID</p></div>
  </div>
</div><script>window.print();</script></body></html>`;
    const blob = new Blob([certHTML], { type: "text/html" });
    const url  = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => { URL.revokeObjectURL(url); setDownloading(false); }, 3000);
  };

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>Intern<span>Hub</span></h2>
          <p style={{ color:"rgba(255,255,255,0.4)", fontSize:12, marginTop:4 }}>{intern?.domain}</p>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-tab">Menu</div>
          {MENU.map(item => (
            <a key={item.label}
              className={item.label === "Certificate" ? "active" : ""}
              onClick={() => navigate(item.path)} style={{ cursor:"pointer" }}>
              <span>{item.icon}</span><span>{item.label}</span>
            </a>
          ))}
          <div className="sidebar-tab" style={{ marginTop:"auto" }}>Account</div>
          <p style={{ fontSize:12, color:"rgba(255,255,255,0.45)", padding:"0 14px 8px" }}>{intern?.name}</p>
          <button onClick={() => { logout(); navigate("/signin"); }}>
            <span>🚪</span><span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Main */}
      <div className="main-content">
        <div className="page-header">
          <h1>🏆 My Certificate</h1>
          <p>Complete all 4 weeks by uploading your assignment files to unlock your certificate.</p>
        </div>

        <div className="grid-2">
          {/* LEFT — Completion Overview */}
          <div className="card">
            <div className="card-header">
              <h3>📊 Completion Overview</h3>
              <span className="badge badge-in-progress">{completedCount} / 4 Weeks</span>
            </div>

            <div style={{ display:"flex", alignItems:"center", gap:20 }}>
              <ResponsiveContainer width={150} height={150}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={46} outerRadius={70} startAngle={90} endAngle={-270} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} week(s)`, n]} />
                </PieChart>
              </ResponsiveContainer>

              <div style={{ flex:1 }}>
                {WEEKS.map(w => {
                  const done = completedWeeks.includes(w);
                  return (
                    <div key={w} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid var(--border)" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                        <span style={{ width:22, height:22, borderRadius:"50%", background: done ? "var(--brand-600)" : "var(--border-strong)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color: done ? "#fff" : "var(--muted-soft)", fontWeight:700 }}>
                          {done ? "✓" : w}
                        </span>
                        <span style={{ fontSize:13, color:"#374151" }}>Week {w}</span>
                      </div>
                      <span style={{ fontSize:12, fontWeight:600, color: done ? "var(--brand-600)" : "var(--muted-soft)" }}>
                        {done ? "Done" : "Pending"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="progress-bar" style={{ marginTop:20 }}>
              <div className="progress-fill" style={{ width:`${(completedCount / 4) * 100}%` }} />
            </div>
            <p style={{ textAlign:"center", fontSize:20, fontWeight:800, color:"var(--brand-600)", margin:"12px 0 0" }}>
              {Math.round((completedCount / 4) * 100)}% Complete
            </p>
          </div>

          {/* RIGHT — Week Status */}
          <div className="card">
            <div className="card-header"><h3>📋 Week Status</h3></div>

            {WEEKS.map(w => {
              const done = completedWeeks.includes(w);
              const sub  = submissions.find(s => s.week === w);
              return (
                <div key={w} style={{
                  display:"flex", alignItems:"center", gap:14, padding:"14px 16px",
                  borderRadius:"var(--radius-md)", marginBottom:10,
                  background: done ? "#F7F7FF" : "#FAFAFD",
                  border: `1.5px solid ${done ? "#C7D2FE" : "var(--border)"}`
                }}>
                  <div style={{ width:36, height:36, borderRadius:"50%", background: done ? "var(--brand-600)" : "var(--border-strong)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>
                    {done ? <span style={{ color:"#fff", fontWeight:700, fontSize:14 }}>✓</span> : <span style={{ color:"var(--muted-soft)", fontWeight:700, fontSize:13 }}>{w}</span>}
                  </div>
                  <div style={{ flex:1 }}>
                    <p style={{ margin:"0 0 2px", fontSize:14, fontWeight:600, color:"var(--ink)" }}>Week {w}</p>
                    {done && sub && (
                      <p style={{ margin:0, fontSize:11, color:"var(--muted)" }}>
                        {sub.originalName || sub.fileName} · {new Date(sub.submittedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <span className={`badge ${done ? "badge-completed" : "badge-pending"}`}>
                    {done ? "Completed" : "Pending"}
                  </span>
                </div>
              );
            })}

            <button className="btn btn-blue" style={{ width:"100%", marginTop:8, padding:"14px 0", fontSize:14 }}
              onClick={() => navigate("/upload")}>
              📁 Upload Files to Progress
            </button>
          </div>
        </div>

        {/* Certificate preview / lock */}
        <div className="card" style={{ position:"relative", overflow:"hidden", padding:28 }}>
          {!allDone && (
            <div style={{ position:"absolute", inset:0, background:"rgba(255,255,255,0.85)", backdropFilter:"blur(4px)", zIndex:10, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12 }}>
              <div style={{ width:72, height:72, background:"var(--surface-100)", border:"2px solid var(--border-strong)", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:32 }}>🔒</div>
              <p style={{ fontWeight:700, color:"#374151", fontSize:18, margin:0 }}>Certificate (Locked)</p>
              <p style={{ color:"var(--muted-soft)", fontSize:14, textAlign:"center", margin:0 }}>
                Complete all 4 weeks to unlock.<br />
                <span style={{ color:"var(--brand-600)", fontWeight:600 }}>{4 - completedCount} week(s) remaining.</span>
              </p>
            </div>
          )}

          <div style={{ textAlign:"center", padding:"20px 40px", border:"8px double #b8860b", borderRadius:4 }}>
            <h2 style={{ fontFamily:"Georgia,serif", fontSize:36, color:"#1e3a5f", letterSpacing:6, margin:"0 0 4px" }}>CERTIFICATE</h2>
            <p style={{ letterSpacing:8, fontSize:12, color:"#888", textTransform:"uppercase", margin:"0 0 20px" }}>of completion</p>
            <p style={{ color:"#555", fontSize:15, margin:"0 0 8px" }}>This certificate is presented to</p>
            <p style={{ fontFamily:"Georgia,serif", fontSize:40, color:"#1e3a5f", fontWeight:700, margin:"0 0 16px", borderBottom:"2px solid #b8860b", display:"inline-block", paddingBottom:8 }}>
              {intern?.name?.toUpperCase()}
            </p>
            <p style={{ color:"#555", fontSize:14, margin:"0 auto 20px", maxWidth:480, lineHeight:1.7 }}>
              For successfully completing all 4 weeks of the <strong>InternHub Internship Program</strong>
            </p>
            <span style={{ background:"#1e3a5f", color:"#fff", padding:"6px 24px", borderRadius:30, fontSize:13, fontWeight:700, letterSpacing:2, display:"inline-block", marginBottom:24 }}>
              {intern?.domain?.toUpperCase()} DOMAIN
            </span>
          </div>

          <div style={{ display:"flex", justifyContent:"center", marginTop:20 }}>
            <button onClick={handleDownload} disabled={!allDone || downloading}
              className="btn"
              style={{
                gap:8, padding:"12px 32px", fontSize:15,
                background: allDone ? "linear-gradient(135deg, var(--brand-600), var(--violet-500))" : "var(--border-strong)",
                color:       allDone ? "#fff" : "var(--muted-soft)",
                boxShadow:   allDone ? "0 8px 20px -6px rgba(79,70,229,0.45)" : "none",
                cursor:      allDone ? "pointer" : "not-allowed",
              }}>
              {allDone ? (downloading ? "⏳ Preparing..." : "⬇️ Download Certificate") : "🔒 Locked — Complete all weeks"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}