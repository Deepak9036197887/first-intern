import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'

const EyeOpen = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
)
const EyeOff = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
)

export default function SignIn() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm]       = useState({ email:'', password:'' })
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email || !form.password) return setError('Email and password are required')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/signin', form)
      login(data.token, data.user)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password')
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Intern<span>Hub</span></h1>
          <p>Intern Project Management System</p>
        </div>
        <h2>Intern Sign In</h2>
        <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:'8px',
          padding:'10px 14px', fontSize:'13px', color:'#166534', marginBottom:'16px' }}>
          <strong>Sample:</strong> arun@gmail.com / Arun123
        </div>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" placeholder="Enter your email"
              value={form.email} onChange={handleChange} autoComplete="email" autoFocus />
          </div>
          <div className="form-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input name="password" type={showPwd ? 'text' : 'password'}
                placeholder="Enter your password" value={form.password}
                onChange={handleChange} autoComplete="current-password" />
              <button type="button" className="eye-btn"
                onClick={() => setShowPwd(p => !p)} tabIndex={-1}>
                {showPwd ? <EyeOpen /> : <EyeOff />}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
        <p className="auth-switch">Don't have an account? <Link to="/signup">Sign Up</Link></p>
        <p className="auth-switch" style={{marginTop:'8px'}}>Admin? <Link to="/admin/login">Admin Login</Link></p>
      </div>
    </div>
  )
}