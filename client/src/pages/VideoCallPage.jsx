// client/src/pages/VideoCallPage.jsx
//
// Lobby for the video-calling feature. Rendered at:
//   /video-call        (intern, wrapped in ProtectedIntern)
//   /admin/video-call   (admin,  wrapped in ProtectedAdmin)
//
// Admins start/end the meeting for their own domain (an admin account is
// already permanently tied to exactly one domain in this system — see
// server/models/Admin.js — so "select a domain" is simply that domain).
// Interns only ever see an invite when a meeting is active for their domain.

import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { getVideoSocket } from '../utils/videoSocket'
import VideoCallRoom from '../components/VideoCallRoom'

export default function VideoCallPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'

  const [meeting, setMeeting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [starting, setStarting] = useState(false)
  const [inCall, setInCall]   = useState(false)

  const fetchActive = useCallback(async () => {
    try {
      const { data } = await api.get('/meeting/active')
      setMeeting(data.meeting || null)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchActive()
    const socket = getVideoSocket()

    const onInvite = (m) => setMeeting(m)
    const onCancelled = () => { setMeeting(null); setInCall(false) }

    socket.on('meeting:invite', onInvite)
    socket.on('meeting:cancelled', onCancelled)
    socket.on('connect', fetchActive)

    return () => {
      socket.off('meeting:invite', onInvite)
      socket.off('meeting:cancelled', onCancelled)
      socket.off('connect', fetchActive)
    }
  }, [fetchActive])

  const startMeeting = async () => {
    setStarting(true)
    setError('')
    try {
      const { data } = await api.post('/meeting/create', { title: `${user?.domain} Team Meeting` })
      setMeeting(data.meeting)
      setInCall(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start meeting')
    } finally {
      setStarting(false)
    }
  }

  const endMeeting = async () => {
    if (!meeting) return
    try {
      await api.post(`/meeting/${meeting.roomId}/end`)
    } catch (err) {
      console.error(err)
    }
    setMeeting(null)
    setInCall(false)
  }

  const backToLobby = useCallback(() => {
    setInCall(false)
    fetchActive()
  }, [fetchActive])

  if (loading) return <div className="loading-screen"><div className="spinner" />Loading...</div>

  if (inCall && meeting) {
    return (
      <div className="video-call-page in-call">
        <VideoCallRoom
          roomId={meeting.roomId}
          meetingTitle={meeting.title}
          isHost={isAdmin}
          onLeave={() => { navigate(isAdmin ? '/admin/dashboard' : '/dashboard') }}
          onEnded={backToLobby}
        />
        {isAdmin && (
          <div className="video-host-actions">
            <button className="btn btn-red" onClick={endMeeting}>🔴 End Meeting for Everyone</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="video-call-page lobby">
      <button className="btn-secondary back-link" onClick={() => navigate(isAdmin ? '/admin/dashboard' : '/dashboard')}>
        ← Back to Dashboard
      </button>

      <div className="card video-lobby-card">
        <div className="card-header">
          <h3>🎥 Video Call</h3>
        </div>

        {error && <div className="error-msg">{error}</div>}

        {isAdmin ? (
          meeting ? (
            <div className="video-lobby-invite">
              <p className="video-lobby-domain">Domain: <strong>{meeting.domain}</strong></p>
              <p>You are hosting <strong>{meeting.title}</strong>.</p>
              <div className="video-lobby-actions">
                <button className="btn btn-blue" onClick={() => setInCall(true)}>🎥 Rejoin Meeting</button>
                <button className="btn btn-red" onClick={endMeeting}>🔴 End Meeting</button>
              </div>
            </div>
          ) : (
            <div className="video-lobby-invite">
              <p className="video-lobby-domain">Domain: <strong>{user?.domain}</strong></p>
              <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
                Start a live meeting — only interns in your domain will be invited.
              </p>
              <button className="btn btn-blue" onClick={startMeeting} disabled={starting}>
                {starting ? 'Starting…' : '🎬 Start Meeting'}
              </button>
            </div>
          )
        ) : (
          meeting ? (
            <div className="video-lobby-invite">
              <p className="video-lobby-domain">📢 Live meeting invite</p>
              <p><strong>{meeting.title}</strong> — hosted by {meeting.hostName}</p>
              <button className="btn btn-blue" onClick={() => setInCall(true)}>🎥 Join Meeting</button>
            </div>
          ) : (
            <div className="empty-state">
              <p>📭 No live meeting right now. You'll be notified here the moment your admin starts one.</p>
            </div>
          )
        )}
      </div>
    </div>
  )
}
