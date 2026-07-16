/// client/src/pages/InternRecord.jsx
import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

export default function InternRecord() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { user }  = useContext(AuthContext);

  const [intern,     setIntern]     = useState(null);
  const [timeline,   setTimeline]   = useState([]);   // admin-set weekly tasks
  const [loading,    setLoading]    = useState(true);
  const [activeTab,  setActiveTab]  = useState("overview");

  // Answer state
  const [answerText,    setAnswerText]    = useState("");
  const [selectedQ,     setSelectedQ]     = useState(null);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerMsg,     setAnswerMsg]     = useState("");

  // Feedback state
  const [feedbackText,    setFeedbackText]    = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMsg,     setFeedbackMsg]     = useState("");

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [internRes, tlRes] = await Promise.all([
        api.get(`/admin/intern/${id}`),
        api.get("/timeline/admin"),
      ]);
      setIntern(internRes.data);
      setTimeline(tlRes.data.weeks || []);
    } catch {
      navigate("/admin/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const sendAnswer = async () => {
    if (!answerText.trim()) return;
    setAnswerLoading(true); setAnswerMsg("");
    try {
      await api.post(`/admin/intern/${id}/answer`, {
        text: answerText.trim(),
        questionId:   selectedQ?._id   || null,
        questionText: selectedQ?.text  || ""
      });
      setAnswerMsg("✅ Answer sent successfully!");
      setAnswerText(""); setSelectedQ(null);
      fetchData();
    } catch (err) {
      setAnswerMsg("❌ " + (err.response?.data?.message || "Failed to send answer"));
    } finally {
      setAnswerLoading(false);
    }
  };

  const sendFeedback = async () => {
    if (!feedbackText.trim()) return;
    setFeedbackLoading(true); setFeedbackMsg("");
    try {
      await api.post(`/admin/intern/${id}/feedback`, { text: feedbackText.trim() });
      setFeedbackMsg("✅ Feedback sent successfully!");
      setFeedbackText("");
      fetchData();
    } catch (err) {
      setFeedbackMsg("❌ " + (err.response?.data?.message || "Failed to send feedback"));
    } finally {
      setFeedbackLoading(false);
    }
  };

  // Status: ONLY Completed or Not Completed — based on file upload
  const internStatus = intern?.aggregate === "Completed" ? "Completed" : "Not Completed";

  // Weekly milestones: only show weeks where admin SET a task
  const getMilestoneStatus = (weekNo) => {
    const hasSub = (intern?.submissions || []).some(s => s.week === weekNo && (s.fileName || s.originalName));
    return hasSub ? "Completed" : "Not Completed";
  };

  const tabs = [
    { key:"overview",  label:"📊 Overview"   },
    { key:"questions", label:"❓ Questions"  },
    { key:"answers",   label:"💬 Answers"    },
    { key:"feedback",  label:"📝 Feedback"   },
    { key:"files",     label:"📁 Files"      },
  ];

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>;

  const unansweredQs = (intern?.questionFromIntern || []).filter(q => !q.isAnswered);

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <button className="btn btn-sm" style={{ background:"rgba(255,255,255,0.08)", color:"#fff", width:"100%", justifyContent:"center", marginBottom:14 }}
            onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <h2 style={{ fontSize:16 }}>{intern?.name}'s Record</h2>
          <p style={{ color:"rgba(255,255,255,0.45)", fontSize:12, marginTop:4 }}>{intern?.domain} Domain</p>
        </div>
        <nav className="sidebar-nav">
          {tabs.map(tab => (
            <a key={tab.key}
              className={activeTab === tab.key ? "active" : ""}
              style={{ cursor:"pointer", position:"relative" }}
              onClick={() => setActiveTab(tab.key)}>
              <span>{tab.label}</span>
              {tab.key === "questions" && unansweredQs.length > 0 && (
                <span style={{ position:"absolute", right:12, background:"var(--red)", color:"#fff", fontSize:10, borderRadius:20, padding:"1px 6px", fontWeight:700 }}>
                  {unansweredQs.length}
                </span>
              )}
            </a>
          ))}
          <div className="sidebar-tab" style={{ marginTop:"auto" }}>Account</div>
          <p style={{ fontSize:12, color:"rgba(255,255,255,0.45)", padding:"0 14px 8px" }}>{user?.employeeId} · {user?.domain} Admin</p>
        </nav>
      </div>

      {/* Main */}
      <div className="main-content">

        {/* ══ OVERVIEW TAB ══ */}
        {activeTab === "overview" && (
          <div>
            <div className="page-header"><h1>{intern?.name}'s Overview</h1></div>

            {/* Info cards */}
            <div className="stats-row" style={{ gridTemplateColumns:"repeat(4,1fr)" }}>
              {[
                { label:"Name",        value: intern?.name },
                { label:"Domain",      value: intern?.domain },
                { label:"Status",      value: internStatus, cls: internStatus === "Completed" ? "badge-completed" : "badge-not-completed" },
                { label:"Submissions", value: intern?.submissions?.length || 0 },
              ].map(c => (
                <div key={c.label} className="card" style={{ marginBottom:0, padding:"16px 14px" }}>
                  <p style={{ fontSize:11, color:"var(--muted-soft)", textTransform:"uppercase", letterSpacing:1, margin:"0 0 6px" }}>{c.label}</p>
                  {c.cls
                    ? <span className={`badge ${c.cls}`}>{c.value}</span>
                    : <p style={{ fontSize:16, fontWeight:700, color:"var(--ink)", margin:0 }}>{c.value}</p>}
                </div>
              ))}
            </div>

            {/* File link */}
            {intern?.uploadFile && (
              <div className="card" style={{ display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ fontSize:28 }}>📄</span>
                <div style={{ flex:1 }}>
                  <p style={{ margin:"0 0 2px", fontWeight:600, fontSize:14, color:"var(--ink)" }}>FILE LINK</p>
                  <p style={{ margin:0, fontSize:13, color:"var(--muted)" }}>{intern.uploadFile}</p>
                </div>
                <a href={`/uploads/${intern.uploadFile}`} download className="btn-secondary" style={{ fontSize:13 }}>
                  ⬇ Download
                </a>
              </div>
            )}

            {/* Weekly Milestones — only admin-set tasks */}
            <div className="card">
              <div className="card-header"><h3>Weekly Milestones</h3></div>

              {timeline.length === 0 ? (
                <div className="empty-state"><p>No weekly tasks have been set yet. Go to Timeline to set tasks.</p></div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr><th>Week</th><th>Task</th><th>Status</th><th>Deadline</th></tr>
                  </thead>
                  <tbody>
                    {timeline.map(entry => {
                      const milestoneStatus = getMilestoneStatus(entry.week);
                      const isCompleted = milestoneStatus === "Completed";
                      return (
                        <tr key={entry.week}>
                          <td style={{ fontWeight:600 }}>Week {entry.week}</td>
                          <td>{entry.task}</td>
                          <td><span className={`badge ${isCompleted ? "badge-completed" : "badge-not-completed"}`}>{milestoneStatus}</span></td>
                          <td style={{ color: entry.deadline ? "var(--yellow)" : "var(--muted-soft)" }}>
                            {entry.deadline
                              ? new Date(entry.deadline).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* ══ QUESTIONS TAB ══ */}
        {activeTab === "questions" && (
          <div>
            <div className="page-header"><h1>Questions from {intern?.name}</h1></div>
            <div className="card">
              {(intern?.questionFromIntern || []).length === 0 ? (
                <div className="empty-state"><p>No questions from this intern yet.</p></div>
              ) : (
                [...intern.questionFromIntern].reverse().map((q, i) => (
                  <div key={i} onClick={() => { setSelectedQ(q); setActiveTab("answers"); }}
                    style={{ padding:"12px 14px", background: q.isAnswered ? "var(--green-bg)" : "#FFF7ED", borderRadius:"var(--radius-sm)", marginBottom:10, borderLeft:`3px solid ${q.isAnswered ? "var(--green)" : "var(--yellow)"}`, cursor:"pointer" }}>
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#374151", fontWeight:500 }}>{q.text}</p>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                      <p style={{ margin:0, fontSize:11, color:"var(--muted-soft)" }}>{new Date(q.askedAt).toLocaleString()}</p>
                      <span className={`badge ${q.isAnswered ? "badge-completed" : "badge-in-progress"}`}>
                        {q.isAnswered ? "✅ Answered" : "⏳ Pending — Click to reply"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ ANSWERS TAB ══ */}
        {activeTab === "answers" && (
          <div>
            <div className="page-header"><h1>Send Answer to {intern?.name}</h1></div>
            <div className="card">
              {selectedQ ? (
                <div style={{ background:"#F0F9FF", borderRadius:"var(--radius-sm)", padding:"10px 14px", marginBottom:14, borderLeft:"3px solid #3b82f6" }}>
                  <p style={{ margin:"0 0 2px", fontSize:12, color:"var(--muted)" }}>Replying to question:</p>
                  <p style={{ margin:0, fontSize:14, color:"#1e40af", fontWeight:500 }}>{selectedQ.text}</p>
                  <button onClick={() => setSelectedQ(null)} style={{ marginTop:6, fontSize:11, color:"var(--red)", background:"none", border:"none", cursor:"pointer", padding:0 }}>✕ Clear</button>
                </div>
              ) : (
                <p style={{ fontSize:13, color:"var(--muted-soft)", marginBottom:12 }}>No question selected. Select from Questions tab or type a general reply.</p>
              )}
              <h3 style={{ margin:"0 0 10px", fontSize:15, fontWeight:600, color:"#374151" }}>📝 Your Answer</h3>
              <textarea className="input-field" value={answerText} onChange={e => setAnswerText(e.target.value)}
                placeholder="Type your answer here..." rows={5} style={{ resize:"vertical" }} />
              {answerMsg && <p style={{ color: answerMsg.startsWith("✅") ? "var(--green)" : "var(--red)", fontSize:13, margin:"8px 0 0" }}>{answerMsg}</p>}
              <button className="btn btn-blue" style={{ marginTop:12 }} onClick={sendAnswer} disabled={answerLoading || !answerText.trim()}>
                {answerLoading ? "Sending..." : "Send Answer"}
              </button>
            </div>
            <div className="card">
              <div className="card-header"><h3>Answer History</h3></div>
              {(intern?.answerFromAdmin || []).length === 0 ? (
                <p style={{ color:"var(--muted-soft)", fontSize:13 }}>No answers sent yet.</p>
              ) : (
                [...intern.answerFromAdmin].reverse().map((a, i) => (
                  <div key={i} style={{ padding:"12px 14px", background:"var(--green-bg)", borderRadius:"var(--radius-sm)", marginBottom:10, borderLeft:"3px solid var(--green)" }}>
                    {a.questionText && <p style={{ margin:"0 0 4px", fontSize:12, color:"var(--muted)" }}>Q: {a.questionText}</p>}
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#166534", fontWeight:500 }}>A: {a.answerText}</p>
                    <p style={{ margin:0, fontSize:11, color:"var(--muted-soft)" }}>{new Date(a.answeredAt).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ FEEDBACK TAB ══ */}
        {activeTab === "feedback" && (
          <div>
            <div className="page-header"><h1>Send Feedback to {intern?.name}</h1></div>
            <div className="card">
              <h3 style={{ margin:"0 0 10px", fontSize:15, fontWeight:600, color:"#374151" }}>📝 Write Feedback</h3>
              <textarea className="input-field" value={feedbackText} onChange={e => setFeedbackText(e.target.value)}
                placeholder="Write your feedback for this intern..." rows={5} style={{ resize:"vertical" }} />
              {feedbackMsg && <p style={{ color: feedbackMsg.startsWith("✅") ? "var(--green)" : "var(--red)", fontSize:13, margin:"8px 0 0" }}>{feedbackMsg}</p>}
              <button className="btn btn-blue" style={{ marginTop:12 }} onClick={sendFeedback} disabled={feedbackLoading || !feedbackText.trim()}>
                {feedbackLoading ? "Sending..." : "Send Feedback"}
              </button>
            </div>
            <div className="card">
              <div className="card-header"><h3>Feedback History</h3></div>
              {(intern?.feedback || []).length === 0 ? (
                <p style={{ color:"var(--muted-soft)", fontSize:13 }}>No feedback sent yet.</p>
              ) : (
                [...intern.feedback].reverse().map((f, i) => (
                  <div key={i} style={{ padding:"12px 14px", background:"var(--yellow-bg)", borderRadius:"var(--radius-sm)", marginBottom:10, borderLeft:"3px solid var(--yellow)" }}>
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#78350f" }}>{f.text}</p>
                    <p style={{ margin:0, fontSize:11, color:"var(--muted-soft)" }}>{new Date(f.createdAt).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ FILES TAB ══ */}
        {activeTab === "files" && (
          <div>
            <div className="page-header"><h1>{intern?.name}'s Submitted Files</h1></div>
            <div className="card">
              {(intern?.submissions || []).length === 0 ? (
                <div className="empty-state"><p>No files submitted yet.</p></div>
              ) : (
                [...intern.submissions].reverse().map((s, i) => {
                  const fileUploaded = !!(s.fileName || s.originalName);
                  return (
                    <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#FAFAFD", borderRadius:"var(--radius-sm)", marginBottom:10, border:"1px solid var(--border)" }}>
                      <span style={{ fontSize:28 }}>📄</span>
                      <div style={{ flex:1 }}>
                        <p style={{ margin:"0 0 3px", fontWeight:600, fontSize:14 }}>{s.originalName || s.fileName}</p>
                        <p style={{ margin:0, fontSize:12, color:"var(--muted-soft)" }}>Week {s.week} · {new Date(s.submittedAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`badge ${fileUploaded ? "badge-completed" : "badge-not-completed"}`}>
                        {fileUploaded ? "Completed" : "Not Completed"}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}