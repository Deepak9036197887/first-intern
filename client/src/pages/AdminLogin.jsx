import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'

const EyeOpen = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
)
const EyeOff = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94
             M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19
             m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
)

// Domain → EmployeeID (matches the Excel database exactly)
const DOMAIN_EMP = {
  'Mern':        'EMP10123',
  'Python':      'EMP10124',
  'Flutter':     'EMP10128',
  'Java':        'EMP10125',
  'NodeJS':      'EMP10131',
  'Django':      'EMP10132',
  'Angular':     'EMP10130',
  'DevOps':      'EMP10126',
  'React':       'EMP10129',
  'DataScience': 'EMP10127',
}
const DOMAINS = Object.keys(DOMAIN_EMP)

export default function AdminLogin() {
  const navigate          = useNavigate()
  const { login }         = useAuth()
  const [form, setForm]   = useState({ employeeId: '', domain: '' })
  const [showEmpId, setShowEmpId] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const updated = { ...form, [e.target.name]: e.target.value }
    // Auto-fill employeeId when domain is selected
    if (e.target.name === 'domain' && e.target.value) {
      updated.employeeId = DOMAIN_EMP[e.target.value] || ''
    }
    setForm(updated)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.employeeId || !form.domain) {
      return setError('Employee ID and Domain are required')
    }
    setLoading(true)
    try {
      const { data } = await api.post('/auth/admin-login', form)

      // ✅ FIX: Store user with role so api.js 401 handler redirects correctly
      const userData = {
        ...data.user,
        role: data.user?.role || 'admin', // ensure role is always set
      }
      login(data.token, userData)

      // ✅ FIX: Always go to admin dashboard — never to intern signin
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Login failed. Please check your Employee ID and Domain.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Intern<span>Hub</span></h1>
          <p>Intern Project Management System</p>
        </div>
        <h2>Admin / Employee Login</h2>

        <div style={{
          background: '#EEF0FF', border: '1px solid #C7D2FE', borderRadius: '10px',
          padding: '12px 14px', fontSize: '13px', color: '#4338CA',
          marginBottom: '16px', lineHeight: '1.7',
        }}>
          <strong>How to login:</strong><br/>
          1. Select your <strong>Domain</strong> (e.g. Mern)<br/>
          2. Your <strong>Employee ID</strong> auto-fills from the database<br/>
          3. Click <strong>Admin Login</strong>
        </div>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Domain (Your Technology)</label>
            <select name="domain" value={form.domain} onChange={handleChange} autoFocus>
              <option value="">Select your domain</option>
              {DOMAINS.map(d => (
                <option key={d} value={d}>{d} — {DOMAIN_EMP[d]}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Employee ID</label>
            <div className="password-wrapper">
              <input
                name="employeeId"
                type={showEmpId ? 'text' : 'password'}
                placeholder="Auto-filled from domain"
                value={form.employeeId}
                onChange={handleChange}
                readOnly={!!form.domain}
                style={{ background: form.domain ? '#f8fafc' : 'white' }}
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowEmpId(p => !p)}
                tabIndex={-1}
              >
                {showEmpId ? <EyeOpen /> : <EyeOff />}
              </button>
            </div>
            {form.domain && (
              <p style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>
                ✅ Auto-filled from database for domain: <strong>{form.domain}</strong>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading || !form.domain}
          >
            {loading ? 'Logging in...' : '🔐 Admin Login'}
          </button>
        </form>

        <p className="auth-switch">
          Intern? <Link to="/signin">Sign In here</Link>
        </p>
      </div>
    </div>
  )
}