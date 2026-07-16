// client/src/pages/TimelinePage.jsx
// CHANGES FROM ORIGINAL:
//   1. Removed "Timetable" from NAV array
//   2. Added deadline display in each week card body
// Everything else UNCHANGED

import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const WEEKS = [1, 2, 3, 4];

// CHANGE: removed Timetable entry from NAV
const NAV = [
  { label: "Dashboard",    icon: "🏠", tab: "dashboard",  path: "/dashboard" },
  { label: "Upload File",  icon: "📁", tab: "upload",     path: "/dashboard" },
  { label: "Question Box", icon: "💬", tab: "chat",       path: "/dashboard" },
  { label: "Feedback",     icon: "⭐", tab: "feedback",   path: "/dashboard" },
  { label: "Certificate",  icon: "🏆", tab: "certificate",path: "/certificate"},
];

const WEEK_COLORS = ["#4F46E5","#7C3AED","#16a34a","#d97706"];
const WEEK_BG     = ["#EEF0FF","#F5F0FF","#ECFDF3","#FFFBEB"];

export default function TimelinePage() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [weeks,   setWeeks]   = useState({ 1:null,2:null,3:null,4:null });
  const [intern,  setIntern]  = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/timeline"), api.get("/intern/me")])
      .then(([tlRes, meRes]) => {
        const map = { 1:null,2:null,3:null,4:null };
        (tlRes.data.weeks || []).forEach(w => { map[w.week] = w; });
        setWeeks(map);
        setIntern(meRes.data.intern || meRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const completedWeeks = (intern?.submissions || [])
    .filter(s => s.fileName || s.fileUrl).map(s => s.week);
  const completedCount = completedWeeks.length;

  if (loading) return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg)"}}>
      <div style={{textAlign:"center"}}>
        <div style={{
          width:48,height:48,borderRadius:"50%",border:"4px solid #6366f1",
          borderTopColor:"transparent",animation:"spin 0.8s linear infinite",margin:"0 auto 12px"
        }}/>
        <p style={{color:"#64748b",fontWeight:600}}>Loading timeline…</p>
      </div>
    </div>
  );

  return (
    <div className="dashboard-layout">
      {/* ── Sidebar — only change: Timetable removed from NAV ── */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>Intern<span>Hub</span></h2>
          <p style={{color:"rgba(255,255,255,0.45)",fontSize:12,marginTop:4}}>
            {user?.domain || ""}
          </p>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-tab">Menu</div>
          {NAV.map(item => (
            <a
              key={item.tab}
              className={item.tab === "timeline" ? "active" : ""}
              onClick={() => navigate(item.path)}
              style={{cursor:"pointer"}}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
          <div className="sidebar-tab" style={{marginTop:"auto"}}>Account</div>
          <button onClick={() => { logout(); navigate("/signin"); }}>
            <span>🚪</span><span>Logout</span>
          </button>
        </nav>
      </div>

      {/* ── Main — UNCHANGED except deadline display ── */}
      <div className="main-content" style={{background:"var(--bg)"}}>

        <div style={{marginBottom:28}}>
          <h1 style={{fontSize:26,fontWeight:800,color:"var(--ink)",letterSpacing:-0.5,display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:28}}>📅</span> Timeline &amp; Schedule
          </h1>
          <p style={{color:"#64748b",fontSize:14,marginTop:4}}>
            Your weekly tasks set by the admin — upload a file each week to mark it complete.
          </p>
        </div>

        {/* Progress banner — UNCHANGED */}
        <div style={{
          background:"linear-gradient(135deg,#14183a 0%,#4338CA 55%,#7C3AED 100%)",
          borderRadius:16,padding:"24px 28px",marginBottom:24,
          display:"flex",alignItems:"center",justifyContent:"space-between",
          boxShadow:"0 20px 48px -16px rgba(79,70,229,0.45)"
        }}>
          <div>
            <p style={{color:"rgba(255,255,255,0.6)",fontSize:13,fontWeight:600,letterSpacing:1,textTransform:"uppercase",marginBottom:6}}>
              Overall Progress
            </p>
            <h2 style={{color:"white",fontSize:32,fontWeight:800,letterSpacing:-1}}>
              {completedCount}<span style={{color:"rgba(255,255,255,0.4)",fontSize:20,fontWeight:500}}> / 4 Weeks</span>
            </h2>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
            {WEEKS.map(w => {
              const done = completedWeeks.includes(w);
              return (
                <div key={w} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
                  <div style={{
                    width:36, height: done ? 52 : 32,
                    borderRadius:8,
                    background: done ? WEEK_COLORS[w-1] : "rgba(255,255,255,0.15)",
                    transition:"all 0.4s ease",
                    boxShadow: done ? `0 4px 12px ${WEEK_COLORS[w-1]}66` : "none"
                  }}/>
                  <span style={{color: done ? WEEK_COLORS[w-1] : "rgba(255,255,255,0.35)",fontSize:11,fontWeight:700}}>
                    W{w}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Week cards */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          {WEEKS.map(weekNo => {
            const entry = weeks[weekNo];
            const done  = completedWeeks.includes(weekNo);
            const sub   = (intern?.submissions||[]).find(s=>s.week===weekNo);
            const color = WEEK_COLORS[weekNo-1];
            const bg    = WEEK_BG[weekNo-1];

            // CHANGE: check if deadline has passed
            const deadlinePassed = entry?.deadline && new Date(entry.deadline) < new Date();

            return (
              <div key={weekNo} style={{
                background:"white",borderRadius:14,
                border: done ? `2px solid ${color}` : "2px solid #f1f5f9",
                boxShadow: done ? `0 4px 20px ${color}22` : "0 1px 4px rgba(0,0,0,0.07)",
                overflow:"hidden",transition:"all 0.3s"
              }}>
                {/* Card header — UNCHANGED */}
                <div style={{
                  background: done ? bg : "#f8fafc",
                  padding:"16px 24px",
                  borderBottom: done ? `1px solid ${color}33` : "1px solid #f1f5f9",
                  display:"flex",alignItems:"center",justifyContent:"space-between"
                }}>
                  <div style={{display:"flex",alignItems:"center",gap:14}}>
                    <div style={{
                      width:44,height:44,borderRadius:"50%",
                      background: done ? color : "#e2e8f0",
                      display:"flex",alignItems:"center",justifyContent:"center",
                      fontSize: done ? 18 : 16,
                      fontWeight:800,color: done ? "white" : "#94a3b8",
                      boxShadow: done ? `0 4px 12px ${color}55` : "none",
                      flexShrink:0
                    }}>
                      {done ? "✓" : weekNo}
                    </div>
                    <div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontWeight:800,fontSize:15,color:"var(--ink)",letterSpacing:0.3}}>
                          WEEK {weekNo}
                        </span>
                        <span style={{
                          fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20,
                          background: done ? color : "#f1f5f9",
                          color: done ? "white" : "#94a3b8",
                          letterSpacing:0.5
                        }}>
                          {done ? "✓ COMPLETED" : "PENDING"}
                        </span>
                        {/* CHANGE: overdue badge */}
                        {!done && deadlinePassed && (
                          <span style={{
                            fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20,
                            background:"#fee2e2",color:"#dc2626",letterSpacing:0.5
                          }}>
                            ⚠ OVERDUE
                          </span>
                        )}
                      </div>
                      {entry && (
                        <p style={{fontSize:12,color:"#94a3b8",marginTop:2}}>
                          Last updated {new Date(entry.updatedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{display:"flex",gap:6}}>
                    {WEEKS.map(w => (
                      <div key={w} style={{
                        width:28,height:8,borderRadius:4,
                        background: completedWeeks.includes(w) ? WEEK_COLORS[w-1] : "#e2e8f0",
                        transition:"all 0.3s"
                      }}/>
                    ))}
                  </div>
                </div>

                {/* Card body */}
                <div style={{padding:"20px 24px"}}>
                  {entry ? (
                    <div>
                      {/* Task — UNCHANGED */}
                      <div style={{
                        display:"flex",gap:12,alignItems:"flex-start",
                        background: done ? bg : "#f8fafc",
                        borderRadius:10,padding:"14px 16px",marginBottom:12,
                        border:`1px solid ${done ? color+"33" : "#f1f5f9"}`
                      }}>
                        <div style={{
                          width:32,height:32,borderRadius:8,
                          background: color,display:"flex",alignItems:"center",
                          justifyContent:"center",fontSize:14,flexShrink:0,
                          boxShadow:`0 2px 8px ${color}44`
                        }}>📋</div>
                        <div>
                          <p style={{fontSize:11,fontWeight:700,color:"#94a3b8",
                            textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>
                            Task
                          </p>
                          <p style={{fontSize:14,fontWeight:600,color:"var(--ink)",lineHeight:1.5}}>
                            {entry.task}
                          </p>
                        </div>
                      </div>

                      {/* Question — UNCHANGED */}
                      {entry.question && (
                        <div style={{
                          display:"flex",gap:12,alignItems:"flex-start",
                          background:"#faf5ff",borderRadius:10,
                          padding:"14px 16px",marginBottom:12,
                          border:"1px solid #e9d5ff"
                        }}>
                          <div style={{
                            width:32,height:32,borderRadius:8,background:"#7c3aed",
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontSize:14,flexShrink:0,boxShadow:"0 2px 8px #7c3aed44"
                          }}>❓</div>
                          <div>
                            <p style={{fontSize:11,fontWeight:700,color:"#94a3b8",
                              textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>
                              Question
                            </p>
                            <p style={{fontSize:14,color:"#374151",lineHeight:1.5}}>
                              {entry.question}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* CHANGE: Deadline display */}
                      {entry.deadline && (
                        <div style={{
                          display:"flex",gap:12,alignItems:"center",
                          background: deadlinePassed ? "#fef2f2" : "#fff7ed",
                          borderRadius:10,padding:"14px 16px",marginBottom:12,
                          border:`1px solid ${deadlinePassed ? "#fecaca" : "#fed7aa"}`
                        }}>
                          <div style={{
                            width:32,height:32,borderRadius:8,
                            background: deadlinePassed ? "#ef4444" : "#f97316",
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontSize:14,flexShrink:0,
                            boxShadow:`0 2px 8px ${deadlinePassed ? "#ef444444" : "#f9731644"}`
                          }}>📅</div>
                          <div>
                            <p style={{fontSize:11,fontWeight:700,
                              color: deadlinePassed ? "#ef4444" : "#ea580c",
                              textTransform:"uppercase",letterSpacing:0.8,marginBottom:3}}>
                              {deadlinePassed ? "⚠ Deadline Passed" : "Deadline"}
                            </p>
                            <p style={{fontSize:14,fontWeight:600,
                              color: deadlinePassed ? "#b91c1c" : "#c2410c"}}>
                              {new Date(entry.deadline).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Submitted file — UNCHANGED */}
                      {done && sub && (
                        <div style={{
                          display:"flex",gap:12,alignItems:"center",
                          background:"#f0fdf4",borderRadius:10,
                          padding:"14px 16px",border:"1px solid #bbf7d0"
                        }}>
                          <div style={{
                            width:32,height:32,borderRadius:8,background:"#16a34a",
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontSize:14,flexShrink:0,boxShadow:"0 2px 8px #16a34a44"
                          }}>✅</div>
                          <div style={{flex:1,minWidth:0}}>
                            <p style={{fontSize:11,fontWeight:700,color:"#16a34a",
                              textTransform:"uppercase",letterSpacing:0.8,marginBottom:2}}>
                              Submitted
                            </p>
                            <p style={{fontSize:13,fontWeight:600,color:"#166534",
                              whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                              {sub.originalName || sub.fileName}
                            </p>
                            <p style={{fontSize:11,color:"#4ade80",marginTop:1}}>
                              {new Date(sub.submittedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Upload CTA — UNCHANGED */}
                      {!done && (
                        <button
                          onClick={() => navigate("/dashboard")}
                          style={{
                            marginTop:8,background:`linear-gradient(135deg,${color},${color}cc)`,
                            color:"white",border:"none",borderRadius:8,padding:"10px 20px",
                            fontSize:13,fontWeight:700,cursor:"pointer",
                            display:"flex",alignItems:"center",gap:8,
                            boxShadow:`0 4px 12px ${color}44`,transition:"all 0.2s"
                          }}
                        >
                          📁 Upload file to complete Week {weekNo}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{
                      display:"flex",alignItems:"center",gap:12,
                      padding:"16px",background:"#f8fafc",borderRadius:10,
                      border:"1px dashed #cbd5e1"
                    }}>
                      <span style={{fontSize:24}}>⏳</span>
                      <p style={{fontSize:13,color:"#94a3b8",fontStyle:"italic"}}>
                        No task assigned yet. Your admin will set one soon.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* All-done CTA — UNCHANGED */}
        {completedCount === 4 && (
          <div style={{
            marginTop:24,
            background:"linear-gradient(135deg,#f59e0b,#d97706)",
            borderRadius:14,padding:"20px 28px",
            display:"flex",alignItems:"center",justifyContent:"space-between",
            boxShadow:"0 8px 28px rgba(245,158,11,0.35)"
          }}>
            <div>
              <p style={{color:"white",fontWeight:800,fontSize:18}}>🎉 All 4 weeks completed!</p>
              <p style={{color:"rgba(255,255,255,0.8)",fontSize:13,marginTop:4}}>
                Your certificate is unlocked and ready to download.
              </p>
            </div>
            <button
              onClick={() => navigate("/certificate")}
              style={{
                background:"white",color:"#d97706",border:"none",
                borderRadius:10,padding:"12px 22px",
                fontSize:14,fontWeight:800,cursor:"pointer",
                boxShadow:"0 4px 16px rgba(0,0,0,0.12)",
                display:"flex",alignItems:"center",gap:8,whiteSpace:"nowrap"
              }}
            >
              🏆 View Certificate →
            </button>
          </div>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}