// client/src/components/VideoCallRoom.jsx
//
// Handles the actual live call: local camera/mic capture, a full-mesh WebRTC
// connection to every other participant (signaled over Socket.IO), the
// responsive video grid, in-call controls, and the participant list.
//
// Mesh topology (every peer connects directly to every other peer) is the
// right fit for the small group sizes an internship-domain call needs
// without standing up a dedicated media server (SFU). For very large calls
// a service like LiveKit/mediasoup would be the next step, but that requires
// its own infrastructure outside this project.

import { useEffect, useRef, useState, useCallback } from 'react'
import { getVideoSocket } from '../utils/videoSocket'

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

export default function VideoCallRoom({ roomId, meetingTitle, isHost, onEnded, onLeave }) {
  const [localStream, setLocalStream]   = useState(null)
  const [camOn, setCamOn]               = useState(true)
  const [micOn, setMicOn]               = useState(true)
  const [participants, setParticipants] = useState([]) // [{socketId,id,name,role,camOn,micOn}]
  const [remoteStreams, setRemoteStreams] = useState({}) // { socketId: MediaStream }
  const [showParticipants, setShowParticipants] = useState(false)
  const [status, setStatus] = useState('connecting') // connecting | live | reconnecting | ended
  const [mediaError, setMediaError] = useState('')

  const localVideoRef  = useRef(null)
  const localStreamRef = useRef(null)
  const peersRef       = useRef(new Map()) // socketId -> RTCPeerConnection
  const socketRef      = useRef(null)

  const cleanupPeer = useCallback((socketId) => {
    const pc = peersRef.current.get(socketId)
    if (pc) {
      pc.close()
      peersRef.current.delete(socketId)
    }
    setRemoteStreams(prev => {
      const copy = { ...prev }
      delete copy[socketId]
      return copy
    })
    setParticipants(prev => prev.filter(p => p.socketId !== socketId))
  }, [])

  const createPeerConnection = useCallback((socketId, isInitiator) => {
    const socket = socketRef.current
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current)
      })
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('video:signal', { to: socketId, candidate: e.candidate })
    }

    pc.ontrack = (e) => {
      setRemoteStreams(prev => ({ ...prev, [socketId]: e.streams[0] }))
    }

    // Basic resilience: try an ICE restart if the link drops mid-call instead
    // of leaving the participant permanently frozen/black.
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'disconnected') {
        setTimeout(() => {
          if (pc.iceConnectionState === 'disconnected' && pc.restartIce) pc.restartIce()
        }, 1500)
      }
    }

    peersRef.current.set(socketId, pc)

    // Attach onnegotiationneeded regardless of initiator role: local media can
    // finish loading (getUserMedia) after this peer connection was already
    // created with zero tracks, and addTrack() at that later point needs a
    // handler on THIS side to actually (re)negotiate and send an offer.
    pc.onnegotiationneeded = async () => {
      try {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit('video:signal', { to: socketId, description: pc.localDescription })
      } catch (err) {
        console.error('Offer creation failed:', err)
      }
    }

    return pc
  }, [])

  const joinRoom = useCallback(() => {
    const socket = socketRef.current
    if (!socket) return
    setStatus(prev => (prev === 'connecting' ? 'connecting' : 'reconnecting'))
    socket.emit('video:join', { roomId })
  }, [roomId])

  // ── Acquire camera/mic once ──────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        localStreamRef.current = stream
        setLocalStream(stream)
        if (localVideoRef.current) localVideoRef.current.srcObject = stream

        // Catch-up: any peer connections created before this stream was ready
        // (e.g. socket 'video:join' events arrived before the camera prompt
        // was resolved) were built with zero tracks. Add them now so
        // onnegotiationneeded fires and an offer/answer actually goes out.
        peersRef.current.forEach(pc => {
          const existingTracks = pc.getSenders().map(s => s.track)
          stream.getTracks().forEach(track => {
            if (!existingTracks.includes(track)) pc.addTrack(track, stream)
          })
        })
      })
      .catch(err => {
        console.error('getUserMedia failed:', err)
        setMediaError('Could not access camera/microphone. Please allow permissions and refresh.')
      })
    return () => {
      cancelled = true
      localStreamRef.current?.getTracks().forEach(t => t.stop())
    }
  }, [])

  // ── Socket + signaling lifecycle ─────────────────────────────────
  useEffect(() => {
    const socket = getVideoSocket()
    socketRef.current = socket

    const handleConnect = () => {
      // Fresh connection OR reconnection after a drop: tear down any stale
      // peer connections first, then rejoin — the server will resend the
      // current participant list and everyone re-negotiates cleanly.
      peersRef.current.forEach(pc => pc.close())
      peersRef.current.clear()
      setRemoteStreams({})
      joinRoom()
    }

    const handleExisting = (existing) => {
      setStatus('live')
      setParticipants(existing.map(p => ({ ...p })))
      existing.forEach(p => createPeerConnection(p.socketId, true))
    }

    const handleParticipantJoined = (p) => {
      setStatus('live')
      setParticipants(prev => (prev.some(x => x.socketId === p.socketId) ? prev : [...prev, p]))
      createPeerConnection(p.socketId, false)
    }

    const handleSignal = async ({ fromSocketId, description, candidate }) => {
      let pc = peersRef.current.get(fromSocketId)
      if (!pc) pc = createPeerConnection(fromSocketId, false)

      try {
        if (description) {
          await pc.setRemoteDescription(new RTCSessionDescription(description))
          if (description.type === 'offer') {
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            socket.emit('video:signal', { to: fromSocketId, description: pc.localDescription })
          }
        } else if (candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate))
        }
      } catch (err) {
        console.error('Signal handling failed:', err)
      }
    }

    const handleParticipantLeft = ({ socketId }) => cleanupPeer(socketId)

    const handleParticipantMedia = ({ socketId, camOn: c, micOn: m }) => {
      setParticipants(prev => prev.map(p => p.socketId === socketId ? { ...p, camOn: c, micOn: m } : p))
    }

    const handleMeetingEnded = () => {
      setStatus('ended')
      onEnded?.()
    }

    const handleDisconnect = () => setStatus('reconnecting')

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('video:existing-participants', handleExisting)
    socket.on('video:participant-joined', handleParticipantJoined)
    socket.on('video:signal', handleSignal)
    socket.on('video:participant-left', handleParticipantLeft)
    socket.on('video:participant-media', handleParticipantMedia)
    socket.on('meeting:ended', handleMeetingEnded)

    if (socket.connected) handleConnect()

    return () => {
      socket.emit('video:leave', { roomId })
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('video:existing-participants', handleExisting)
      socket.off('video:participant-joined', handleParticipantJoined)
      socket.off('video:signal', handleSignal)
      socket.off('video:participant-left', handleParticipantLeft)
      socket.off('video:participant-media', handleParticipantMedia)
      socket.off('meeting:ended', handleMeetingEnded)
      peersRef.current.forEach(pc => pc.close())
      peersRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, createPeerConnection, cleanupPeer, joinRoom, onEnded])

  useEffect(() => {
    if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream
  }, [localStream])

  const toggleCam = () => {
    const next = !camOn
    localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = next })
    setCamOn(next)
    socketRef.current?.emit('video:media-state', { roomId, camOn: next, micOn })
  }

  const toggleMic = () => {
    const next = !micOn
    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = next })
    setMicOn(next)
    socketRef.current?.emit('video:media-state', { roomId, camOn, micOn: next })
  }

  const handleLeave = () => {
    socketRef.current?.emit('video:leave', { roomId })
    peersRef.current.forEach(pc => pc.close())
    peersRef.current.clear()
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    onLeave?.()
  }

  const tileCount = participants.length + 1

  return (
    <div className="video-call-room">
      <div className="video-call-topbar">
        <div>
          <h3>{meetingTitle || 'Live Meeting'}</h3>
          <span className={`video-status-pill ${status}`}>
            {status === 'live' && '🟢 Live'}
            {status === 'connecting' && '🟡 Connecting…'}
            {status === 'reconnecting' && '🟠 Reconnecting…'}
            {status === 'ended' && '⚪ Ended'}
          </span>
        </div>
        <button className="btn-secondary" onClick={() => setShowParticipants(s => !s)}>
          👥 Participants ({tileCount})
        </button>
      </div>

      {mediaError && <div className="video-media-error">{mediaError}</div>}

      <div className="video-call-body">
        <div className={`video-grid tiles-${Math.min(tileCount, 9)}`}>
          <div className="video-tile local">
            <video ref={localVideoRef} autoPlay muted playsInline />
            {!camOn && <div className="video-tile-avatar">🎥❌</div>}
            <span className="video-tile-name">You {isHost ? '(Host)' : ''} {!micOn && '🔇'}</span>
          </div>

          {participants.map(p => (
            <RemoteTile key={p.socketId} participant={p} stream={remoteStreams[p.socketId]} />
          ))}
        </div>

        {showParticipants && (
          <div className="participants-panel">
            <h4>In this meeting</h4>
            <div className="participant-row">
              <span>You {isHost ? '(Host)' : ''}</span>
              <span>{micOn ? '🎤' : '🔇'} {camOn ? '📷' : '🚫'}</span>
            </div>
            {participants.map(p => (
              <div className="participant-row" key={p.socketId}>
                <span>{p.name} {p.role === 'admin' ? '(Host)' : ''}</span>
                <span>{p.micOn === false ? '🔇' : '🎤'} {p.camOn === false ? '🚫' : '📷'}</span>
              </div>
            ))}
            {participants.length === 0 && <p className="participants-empty">Waiting for others to join…</p>}
          </div>
        )}
      </div>

      <div className="video-controls">
        <button className={`control-btn ${!micOn ? 'off' : ''}`} onClick={toggleMic} title="Toggle microphone">
          {micOn ? '🎤' : '🔇'}
        </button>
        <button className={`control-btn ${!camOn ? 'off' : ''}`} onClick={toggleCam} title="Toggle camera">
          {camOn ? '📷' : '🚫'}
        </button>
        <button className="control-btn danger" onClick={handleLeave} title="Leave meeting">
          📞 Leave
        </button>
      </div>
    </div>
  )
}

function RemoteTile({ participant, stream }) {
  const ref = useRef()
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream
  }, [stream])

  return (
    <div className="video-tile">
      <video ref={ref} autoPlay playsInline />
      {participant.camOn === false && <div className="video-tile-avatar">🎥❌</div>}
      <span className="video-tile-name">
        {participant.name} {participant.role === 'admin' ? '(Host)' : ''} {participant.micOn === false && '🔇'}
      </span>
      {!stream && <div className="video-tile-loading">Connecting…</div>}
    </div>
  )
}