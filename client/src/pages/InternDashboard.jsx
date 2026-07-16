import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { io } from 'socket.io-client'

let socket = null

export default function InternDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [intern, setIntern] = useState(null)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [loading, setLoading] = useState(true)

  // Upload
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef()

  // Timeline — for upload lock logic
  const [weekTasks, setWeekTasks] = useState([])

  // Chat
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const chatEndRef = useRef()

  // Feedback
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbacks, setFeedbacks] = useState([])
  const [feedbackSent, setFeedbackSent] = useState('')

  useEffect(() => {
    fetchDashboard()
    fetchMessages()
    fetchFeedbacks()
    fetchWeekTasks()

    socket = io('http://localhost:5000')
    if (user?.id) {
      socket.emit('join-room', user.id)
      socket.on('receive-message', (msg) => {
        setMessages(prev => [...prev, msg])
      })
    }

    return () => { if (socket) socket.disconnect() }
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchDashboard = async () => {
    try {
      const { data } = await api.get('/intern/me')
      setIntern(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async () => {
    try {
      const { data } = await api.get('/intern/messages')
      setMessages(data.thread || [])
      setFeedbacks(data.feedbackThread || [])
    } catch (err) { console.error(err) }
  }

  const fetchFeedbacks = async () => {
    // feedbacks are loaded together in fetchMessages above
  }

  const fetchWeekTasks = async () => {
    try {
      const { data } = await api.get('/timeline')
      setWeekTasks(data.weeks || [])
    } catch (err) { console.error(err) }
  }

  const handleFileSelect = (f) => {
    setFile(f)
    setUploadSuccess('')
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setUploadProgress(0)
    const formData = new FormData()
    formData.append('file', file)
    try {
      await api.post('/intern/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          setUploadProgress(Math.round((e.loaded / e.total) * 100))
        }
      })
      setUploadSuccess('✅ File uploaded successfully! Status updated to Completed.')
      setFile(null)
      fetchDashboard()
    } catch (err) {
      setUploadSuccess('❌ Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const sendMessage = async () => {
    if (!chatInput.trim()) return
    const text = chatInput.trim()
    const msg = { sender: 'intern', text, createdAt: new Date() }
    setMessages(prev => [...prev, msg])
    socket?.emit('send-message', { internId: user.id, message: text, sender: 'intern' })
    setChatInput('')
    try { await api.post('/intern/question', { text }) }
    catch (err) { console.error(err) }
  }

  const sendFeedback = async () => {
    if (!feedbackText.trim()) return
    try {
      await api.post('/intern/feedback', { text: feedbackText.trim() })
      setFeedbackSent('✅ Feedback submitted to admin!')
      setFeedbackText('')
      fetchMessages()
    } catch (err) {
      setFeedbackSent('❌ Failed to send feedback.')
    }
  }

  const handleLogout = () => { logout(); navigate('/signin') }

  // ── Upload lock logic ──────────────────────────────────────────────────────
  // currentWeek = number of submissions intern has done + 1 (next week to submit)
  const submittedWeeks  = (intern?.submissions || []).map(s => s.week)
  const currentWeek     = Math.min((intern?.submissions?.length || 0) + 1, 4)
  const hasTaskThisWeek = weekTasks.some(t => t.week === currentWeek)
  const alreadySubmittedThisWeek = submittedWeeks.includes(currentWeek)
  // Locked when: intern submitted this week BUT admin hasn't set next week's task yet
  // OR intern submitted all 4 weeks
  const isUploadLocked  = alreadySubmittedThisWeek || (intern?.submissions?.length || 0) >= 4
  const isWaitingForNextWeek = alreadySubmittedThisWeek && !hasTaskThisWeek && currentWeek <= 4

  // Build chart data from submissions
  const chartData = intern?.submissions?.map((sub, i) => ({
    name: `Week ${sub.week}`,
    'Hours Spent': sub.hoursSpent || 0,
    'Deadline Hours': 40,
    status: sub.status
  })) || []

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>

  const statusColor = intern?.aggregate === 'Completed' ? 'badge-completed'
    : intern?.aggregate === 'In Progress' ? 'badge-in-progress' : 'badge-not-completed'

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>Intern<span>Hub</span></h2>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-tab">MENU</div>
          {[
            { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
            { id: 'upload', icon: '📁', label: 'Upload File' },
            { id: 'chat', icon: '💬', label: 'Question Box' },

            { id: 'feedback', icon: '⭐', label: 'Feedback' },
          ].map(tab => (
            <a
              key={tab.id}
              className={activeTab === tab.id ? 'active' : ''}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </a>
          ))}
          {/* Navigate to standalone pages */}
          <a onClick={() => navigate('/video-call')} style={{ cursor: 'pointer' }}>
            <span>🎥</span><span>Video Call</span>
          </a>
          <a onClick={() => navigate('/certificate')} style={{ cursor: 'pointer' }}>
            <span>🏆</span><span>Certificate</span>
          </a>
          <div className="sidebar-tab" style={{ marginTop: 'auto' }}>ACCOUNT</div>
          <button onClick={handleLogout}>
            <span>🚪</span><span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Main */}
      <div className="main-content">
        {/* Welcome Banner */}
        <div className="welcome-banner">
          <h2>Welcome, {intern?.name || user?.name}! 👋</h2>
          <p>ASSIGNMENT 1 — Task for Week {intern?.currentWeek || 1}</p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
            <span className="week-badge">📅 Week {intern?.currentWeek || 1}</span>
            <span className="week-badge">🎯 Domain: {intern?.domain}</span>
            <span className={`badge ${statusColor}`} style={{ padding: '4px 12px' }}>
              {intern?.aggregate}
            </span>
          </div>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <>
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#eff6ff' }}>📤</div>
                <div className="stat-info">
                  <h4>{intern?.submissions?.length || 0}</h4>
                  <p>Submissions</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#f0fdf4' }}>✅</div>
                <div className="stat-info">
                  <h4>{intern?.submissions?.filter(s => s.status === 'On Time').length || 0}</h4>
                  <p>On Time</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#fef2f2' }}>⏰</div>
                <div className="stat-info">
                  <h4>{intern?.submissions?.filter(s => s.status === 'Late').length || 0}</h4>
                  <p>Late</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#fefce8' }}>💬</div>
                <div className="stat-info">
                  <h4>{intern?.messages?.length || 0}</h4>
                  <p>Messages</p>
                </div>
              </div>
            </div>

          </>
        )}

        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div className="card">
            <div className="card-header">
              <h3>📁 Upload Assignment File</h3>
            </div>

            {/* ── Upload Lock Banner ── */}
            {isUploadLocked && intern?.submissions?.length < 4 && (
              <div style={{
                background: '#fef3c7', border: '1.5px solid #f59e0b',
                borderRadius: '10px', padding: '16px 20px', marginBottom: '16px',
                display: 'flex', alignItems: 'flex-start', gap: '12px'
              }}>
                <span style={{ fontSize: '22px', flexShrink: 0 }}>🔒</span>
                <div>
                  <p style={{ fontWeight: 700, color: '#92400e', fontSize: '14px', marginBottom: '4px' }}>
                    Week {currentWeek - 1} submitted — waiting for next week's task
                  </p>
                  <p style={{ fontSize: '13px', color: '#a16207', lineHeight: '1.6' }}>
                    You have completed <strong>Week {currentWeek - 1}</strong>.
                    Your admin will publish the <strong>Week {currentWeek}</strong> task soon.
                    Upload will unlock automatically once the next task is assigned.
                  </p>
                </div>
              </div>
            )}

            {intern?.submissions?.length >= 4 && (
              <div style={{
                background: '#f0fdf4', border: '1.5px solid #22c55e',
                borderRadius: '10px', padding: '16px 20px', marginBottom: '16px',
                display: 'flex', alignItems: 'flex-start', gap: '12px'
              }}>
                <span style={{ fontSize: '22px', flexShrink: 0 }}>🎉</span>
                <div>
                  <p style={{ fontWeight: 700, color: '#166534', fontSize: '14px', marginBottom: '4px' }}>
                    All 4 weeks completed!
                  </p>
                  <p style={{ fontSize: '13px', color: '#15803d' }}>
                    You have submitted all weeks. Your certificate is now available.
                  </p>
                </div>
              </div>
            )}

            {!isUploadLocked && hasTaskThisWeek && (
              <div style={{
                background: '#eff6ff', border: '1.5px solid #3b82f6',
                borderRadius: '10px', padding: '12px 16px', marginBottom: '16px',
                display: 'flex', alignItems: 'center', gap: '10px'
              }}>
                <span style={{ fontSize: '18px' }}>📋</span>
                <div>
                  <p style={{ fontWeight: 700, color: '#1d4ed8', fontSize: '13px', marginBottom: '2px' }}>
                    Week {currentWeek} Task
                  </p>
                  <p style={{ fontSize: '13px', color: '#2563eb' }}>
                    {weekTasks.find(t => t.week === currentWeek)?.task || 'Upload your project file for this week'}
                  </p>
                </div>
              </div>
            )}

            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''} ${isUploadLocked ? 'upload-locked' : ''}`}
              style={{ opacity: isUploadLocked ? 0.45 : 1, pointerEvents: isUploadLocked ? 'none' : 'auto' }}
              onClick={() => fileRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                const f = e.dataTransfer.files[0]
                if (f) handleFileSelect(f)
              }}
            >
              <div className="upload-icon">☁️</div>
              {file ? (
                <>
                  <h4>📄 {file.name}</h4>
                  <p>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </>
              ) : (
                <>
                  <h4>Click to select or drag & drop your file</h4>
                  <p>Supports ZIP, PDF, DOCX, JS, PY, DART and more — Max 50MB</p>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e.target.files[0])}
              />
            </div>

            {uploading && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}>
                  <span>Uploading...</span><span>{uploadProgress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            {uploadSuccess && (
              <div style={{
                marginTop: '16px', padding: '12px', borderRadius: '8px',
                background: uploadSuccess.startsWith('✅') ? '#f0fdf4' : '#fef2f2',
                color: uploadSuccess.startsWith('✅') ? '#16a34a' : '#dc2626',
                border: `1px solid ${uploadSuccess.startsWith('✅') ? '#bbf7d0' : '#fecaca'}`,
                fontSize: '14px'
              }}>
                {uploadSuccess}
              </div>
            )}

            <button
              className="btn btn-blue"
              style={{ marginTop: '16px', width: '100%', padding: '12px', fontSize: '15px',
                opacity: isUploadLocked ? 0.4 : 1, cursor: isUploadLocked ? 'not-allowed' : 'pointer' }}
              onClick={handleUpload}
              disabled={!file || uploading || isUploadLocked}
            >
              {isUploadLocked ? '🔒 Upload Locked — Waiting for Next Week' : uploading ? 'Uploading...' : '⬆️ Upload to Admin'}
            </button>

            {/* Submission History */}
            {intern?.submissions?.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <h4 style={{ marginBottom: '12px', color: '#374151', fontWeight: 700 }}>📋 Submission History</h4>
                {intern.submissions.map((sub, i) => (
                  <div key={i} className="timetable-row">
                    <div className="week-num">W{sub.week}</div>
                    <div className="timetable-info">
                      <h5>{sub.originalName || sub.fileName}</h5>
                      <p>Submitted: {new Date(sub.submittedAt).toLocaleString()}</p>
                    </div>
                    <span className={`badge badge-${sub.status?.toLowerCase().replace(' ', '-')}`}>
                      {sub.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Chat / Question Tab */}
        {activeTab === 'chat' && (
          <div className="card">
            <div className="card-header">
              <h3>💬 Question Box — Chat with Admin</h3>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Real-time messaging</span>
            </div>

            <div className="chat-box">
              <div className="chat-messages">
                {messages.length === 0 && (
                  <div className="empty-state">
                    <p>No messages yet. Ask your admin anything!</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`chat-message ${msg.sender}`}>
                    <div className="message-bubble">{msg.text}</div>
                    <div className="message-time">
                      {msg.sender === 'admin' ? '👤 Admin' : '🎓 You'} •{' '}
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="chat-input-row">
                <textarea
                  className="chat-input"
                  placeholder="Type your question..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  rows={1}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                />
                <button className="btn-send" onClick={sendMessage} disabled={!chatInput.trim()}>
                  Send
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Timetable Tab */}
        {activeTab === 'timetable' && (
          <div className="card">
            <div className="card-header">
              <h3>📅 Personal Progress — Week-by-Week</h3>
            </div>

            {intern?.submissions?.length === 0 ? (
              <div className="empty-state">
                <p>No submissions yet. Your timetable will appear here after your first upload.</p>
              </div>
            ) : (
              <>
                {intern.submissions.map((sub, i) => (
                  <div key={i} className="timetable-row">
                    <div className="week-num">W{sub.week}</div>
                    <div className="timetable-info">
                      <h5>{sub.originalName || sub.fileName}</h5>
                      <p>
                        Submitted: {new Date(sub.submittedAt).toLocaleString()}
                        {sub.deadline && ` • Deadline: ${new Date(sub.deadline).toLocaleDateString()}`}
                        {sub.hoursSpent > 0 && ` • ${sub.hoursSpent}h spent`}
                      </p>
                    </div>
                    <span className={`badge badge-${sub.status?.toLowerCase().replace(' ', '-')}`}>
                      {sub.status === 'On Time' ? '✅' : sub.status === 'Late' ? '⚠️' : '⏳'} {sub.status}
                    </span>
                  </div>
                ))}
                <div className="card" style={{ marginTop: '20px' }}>
                  <h4 style={{ marginBottom: '16px', fontWeight: 700 }}>
                    📊 Weekly Performance Chart
                  </h4>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <ReferenceLine y={40} stroke="#dc2626" strokeDasharray="5 5" />
                        <Bar dataKey="Hours Spent" fill="#2563eb" radius={[4,4,0,0]} />
                        <Bar dataKey="Deadline Hours" fill="#fca5a5" radius={[4,4,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Feedback Tab */}
        {activeTab === 'feedback' && (
          <div className="card">
            <div className="card-header">
              <h3>⭐ Feedback</h3>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px', fontSize: '14px' }}>
                Send Feedback to Admin
              </label>
              <textarea
                className="feedback-input"
                placeholder="Write your feedback, suggestions, or concerns..."
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
              />
              {feedbackSent && (
                <p style={{
                  fontSize: '13px', marginTop: '8px',
                  color: feedbackSent.startsWith('✅') ? '#16a34a' : '#dc2626'
                }}>{feedbackSent}</p>
              )}
              <button
                className="btn btn-blue"
                style={{ marginTop: '12px' }}
                onClick={sendFeedback}
                disabled={!feedbackText.trim()}
              >
                📨 Submit Feedback
              </button>
            </div>

            <div className="divider" />

            <h4 style={{ fontWeight: 700, marginBottom: '16px' }}>Feedback History</h4>
            {feedbacks.length === 0 ? (
              <div className="empty-state"><p>No feedback yet.</p></div>
            ) : (
              feedbacks.map((fb, i) => (
                <div key={i} style={{
                  padding: '14px', background: fb.sender === 'admin' ? '#eff6ff' : '#f8fafc',
                  borderRadius: '10px', marginBottom: '10px',
                  border: `1px solid ${fb.sender === 'admin' ? '#bfdbfe' : '#e2e8f0'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 600, fontSize: '13px', color: fb.sender === 'admin' ? '#1d4ed8' : '#374151' }}>
                      {fb.sender === 'admin' ? '👤 Admin' : '🎓 You'}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(fb.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ fontSize: '14px', color: '#374151' }}>{fb.text}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}