import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const STATUS_COLORS = {
  Completed:     "#22c55e",
  "Not Completed": "#ef4444",
  "In Progress": "#f59e0b",
};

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
    const s =
      status === "Completed"     ? { bg:"#dcfce7", color:"#166534", border:"#bbf7d0" } :
      status === "Not Completed" ? { bg:"#fee2e2", color:"#991b1b", border:"#fecaca" } :
                                   { bg:"#fef9c3", color:"#854d0e", border:"#fde68a" };
    return (
      <span style={{ padding:"3px 12px", borderRadius:20, fontSize:12, fontWeight:700,
        background:s.bg, color:s.color, border:`1px solid ${s.border}` }}>
        {status || "Not Completed"}
      </span>
    );
  };

  const SortIcon = ({ status }) => (
    <span style={{
      display:"inline-flex", alignItems:"center", justifyContent:"center",
      width:26, height:26, borderRadius:"50%", fontWeight:800, fontSize:14,
      background: status === "Completed" ? "#dcfce7" : "#fee2e2",
      color:      status === "Completed" ? "#16a34a" : "#dc2626",
    }}>
      {status === "Completed" ? "✓" : "✗"}
    </span>
  );
  // ── End of original logic ──────────────────────────────────────────────────

  if (loading) return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center",
      justifyContent:"center", minHeight:"100vh", fontFamily:"Inter,sans-serif" }}>
      <div style={{ width:36, height:36, border:"4px solid #e2e8f0",
        borderTop:"4px solid #1e3a8a", borderRadius:"50%", animation:"spin 1s linear infinite" }}/>
      <p style={{ color:"#64748b", marginTop:12 }}>Loading dashboard...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  /* ── SIDEBAR TAB CONFIG ── */
  const TABS = [
    { key:"OVERVIEW",      label:"ALL" },
    { key:"COMPLETED",     label:"COMPLETED" },
    { key:"NOT_COMPLETED", label:"NOT COMPLETED" },
    { key:"FEEDBACK",      label:"FEEDBACK" },
    { key:"TIMELINE",      label:"TIMELINE" },
  ];

  const SB  = { border:"none", background:"none", cursor:"pointer", color:"#64748b",
    fontSize:10, fontWeight:700, padding:"16px 4px", width:"100%", letterSpacing:1,
    display:"flex", alignItems:"center", justifyContent:"center" };
  const SBA = { ...SB, color:"#fff", background:"rgba(255,255,255,0.12)",
    borderRight:"3px solid #60a5fa" };

  return (
    <div style={{ display:"flex", flexDirection:"column", minHeight:"100vh",
      fontFamily:"Inter,sans-serif", background:"#f1f5f9" }}>

      {/* ── Dark top header ── */}
      <div style={{ background:"#0f2547", padding:"14px 24px",
        display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <h1 style={{ margin:0, color:"#fff", fontSize:22, fontWeight:800, letterSpacing:1 }}>
          ADMIN DASHBOARD
        </h1>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <span style={{ color:"#94a3b8", fontSize:13 }}>
            🪪 {user?.employeeId} · {user?.domain}
          </span>
          <button
            onClick={() => { logout(); navigate("/admin-login"); }}
            style={{ background:"#dc2626", color:"#fff", border:"none", borderRadius:8,
              padding:"6px 18px", cursor:"pointer", fontWeight:700, fontSize:13 }}>
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background:"#fee2e2", color:"#991b1b", padding:"10px 24px",
          fontSize:13, borderBottom:"1px solid #fecaca" }}>
          {error}
        </div>
      )}

      {/* ── Body: narrow sidebar + table + charts ── */}
      <div style={{ flex:1, display:"flex", overflow:"hidden" }}>

        {/* Narrow vertical-tab sidebar */}
        <div style={{ width:48, background:"#0f2547", display:"flex",
          flexDirection:"column", alignItems:"center", paddingTop:8 }}>
          {TABS.map(t => (
            <button key={t.key} style={activeTab === t.key ? SBA : SB}
              onClick={() => {
                if (t.key === "TIMELINE") { navigate("/admin/timeline"); return; }
                setActiveTab(t.key);
              }}
              title={t.label}>
              <span style={{ writingMode:"vertical-rl", transform:"rotate(180deg)" }}>
                {t.label}
              </span>
            </button>
          ))}
        </div>

        {/* Intern table */}
        <div style={{ flex:1, overflowY:"auto", padding:20 }}>
          <div style={{ background:"#fff", borderRadius:12,
            boxShadow:"0 1px 4px rgba(0,0,0,0.08)", overflow:"hidden" }}>

            {/* Table header row */}
            <div style={{ display:"grid", gridTemplateColumns:"2fr 2fr 1fr 80px",
              padding:"12px 16px", background:"#f8fafc",
              borderBottom:"1px solid #e2e8f0" }}>
              {["NAME ↕","STATUS ↕","SORTABLED","ACTION"].map(h => (
                <span key={h} style={{ fontSize:11, fontWeight:700,
                  color:"#64748b", letterSpacing:0.8, textTransform:"uppercase" }}>
                  {h}
                </span>
              ))}
            </div>

            {/* Rows */}
            {filtered.length === 0 ? (
              <div style={{ padding:"40px 16px", textAlign:"center",
                color:"#94a3b8", fontSize:14 }}>
                No interns found.
              </div>
            ) : filtered.map((intern, idx) => (
              <div key={intern._id}
                style={{ display:"grid", gridTemplateColumns:"2fr 2fr 1fr 80px",
                  alignItems:"center", padding:"12px 16px",
                  borderBottom:"1px solid #f1f5f9",
                  background: idx % 2 === 0 ? "#fff" : "#fafbfc",
                  cursor:"pointer", transition:"background 0.15s" }}
                onClick={() => navigate(`/admin/intern/${intern._id}`)}
                onMouseEnter={e => e.currentTarget.style.background = "#eff6ff"}
                onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? "#fff" : "#fafbfc"}
              >
                <span style={{ fontWeight:700, color:"#0f172a", fontSize:14 }}>
                  {intern.name}
                </span>
                <StatusBadge status={intern.aggregate || "Not Completed"} />
                <SortIcon    status={intern.aggregate || "Not Completed"} />
                <button
                  onClick={e => { e.stopPropagation(); navigate(`/admin/intern/${intern._id}`); }}
                  style={{ background:"#1e3a8a", color:"#fff", border:"none",
                    borderRadius:8, padding:"5px 14px", fontSize:12,
                    fontWeight:700, cursor:"pointer" }}>
                  View →
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right charts panel */}
        <div style={{ width:290, padding:"20px 20px 20px 0",
          display:"flex", flexDirection:"column", gap:16, overflowY:"auto" }}>

          {/* Pie */}
          <div style={{ background:"#fff", borderRadius:12, padding:16,
            boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
            <p style={{ margin:"0 0 10px", fontSize:11, fontWeight:700,
              color:"#0f172a", letterSpacing:0.8, textTransform:"uppercase" }}>
              OVERALL COMPLETION STATUS
            </p>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={58}
                    innerRadius={28} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] || "#94a3b8"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} interns`, n]} />
                  <Legend iconType="circle" iconSize={8}
                    formatter={v => <span style={{ fontSize:11, color:"#64748b" }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ fontSize:12, color:"#94a3b8", textAlign:"center", padding:"24px 0" }}>
                No data yet
              </p>
            )}
          </div>

          {/* Bar */}
          <div style={{ background:"#fff", borderRadius:12, padding:16,
            boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
            <p style={{ margin:"0 0 10px", fontSize:11, fontWeight:700,
              color:"#0f172a", letterSpacing:0.8, textTransform:"uppercase" }}>
              WEEKLY PROGRESS (All Interns)
            </p>
            {weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={weeklyData} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={{ fontSize:10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize:10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="Interns" radius={[4,4,0,0]}>
                    {weeklyData.map((_, i) => (
                      <Cell key={i}
                        fill={["#7c3aed","#2563eb","#16a34a","#ea580c"][i % 4]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ fontSize:12, color:"#94a3b8", textAlign:"center", padding:"24px 0" }}>
                No data yet
              </p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}