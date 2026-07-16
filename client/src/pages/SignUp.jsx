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
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
)

const DOMAINS = ['Mern','Python','Flutter','Java','NodeJS','Django','Angular','DevOps','React','DataScience']

export default function SignUp() {
  const navigate = useNavigate()
  const { } = useAuth()
  const [form, setForm]           = useState({ name:'', domain:'', email:'', password:'' })
  const [showPwd, setShowPwd]     = useState(false)
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name || !form.domain || !form.email || !form.password)
      return setError('All fields are required')
    if (form.password.length < 6)
      return setError('Password must be at least 6 characters')

    setLoading(true)
    try {
      const DOMAIN_EMP = {'Mern':'EMP10123','Python':'EMP10124','Flutter':'EMP10128','Java':'EMP10125',
        'NodeJS':'EMP10131','Django':'EMP10132','Angular':'EMP10130',
        'DevOps':'EMP10126','React':'EMP10129','DataScience':'EMP10127'}
      await api.post('/auth/signup', { ...form, employeeId: DOMAIN_EMP[form.domain] })
      navigate('/signin')
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try again.')
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Intern<span>Hub</span></h1>
          <p>Intern Project Management System</p>
        </div>
        <h2>Create Intern Account</h2>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input name="name" placeholder="Enter your full name"
              value={form.name} onChange={handleChange} autoComplete="name" autoFocus />
          </div>
          <div className="form-group">
            <label>Domain / Technology</label>
            <select name="domain" value={form.domain} onChange={handleChange}>
              <option value="">Select your domain</option>
              {DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" placeholder="Enter your email"
              value={form.email} onChange={handleChange} autoComplete="email" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input name="password" type={showPwd ? 'text' : 'password'}
                placeholder="Create a password" value={form.password}
                onChange={handleChange} autoComplete="new-password" />
              <button type="button" className="eye-btn"
                onClick={() => setShowPwd(p => !p)} tabIndex={-1}>
                {showPwd ? <EyeOpen /> : <EyeOff />}
              </button>
            </div>
          </div>
          {form.domain && (
            <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:'8px',
              padding:'10px 14px', fontSize:'13px', color:'#1d4ed8', marginBottom:'12px' }}>
              ✅ Your assigned employee: <strong>
                {{'Mern':'EMP10123','Python':'EMP10124','Flutter':'EMP10128','Java':'EMP10125',
                  'NodeJS':'EMP10131','Django':'EMP10132','Angular':'EMP10130',
                  'DevOps':'EMP10126','React':'EMP10129','DataScience':'EMP10127'}[form.domain]}
              </strong> (auto-assigned)
            </div>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/signin">Sign In</Link></p>
        <p className="auth-switch" style={{marginTop:'8px'}}>Admin? <Link to="/admin/login">Admin Login</Link></p>
      </div>
    </div>
  )
}