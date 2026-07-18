import { useState, useEffect, useRef } from 'react'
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
const DOMAIN_EMP = {'Mern':'EMP10123','Python':'EMP10124','Flutter':'EMP10128','Java':'EMP10125',
  'NodeJS':'EMP10131','Django':'EMP10132','Angular':'EMP10130',
  'DevOps':'EMP10126','React':'EMP10129','DataScience':'EMP10127'}

const EMAIL_REGEX = /^\S+@\S+\.\S+$/
// Protocol is optional since users often paste the URL straight from
// LinkedIn's "Public profile & URL" box, which omits "https://".
const LINKEDIN_REGEX = /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|pub|company)\/[a-zA-Z0-9\-_%]+\/?$/i

// Strips any whitespace that sneaks in from copy-paste (e.g. "in/ username")
const cleanLinkedinUrl = (val) => val.replace(/\s+/g, '')

export default function SignUp() {
  const navigate = useNavigate()
  const { } = useAuth()
  const [form, setForm] = useState({
    name: '', domain: '', email: '', password: '', confirmPassword: '', linkedinUrl: '',
  })
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // ── Email OTP state ──────────────────────────────────────────────
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [otpInfo, setOtpInfo] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const lastOtpEmailRef = useRef('')

  // Resend cooldown ticker
  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [resendCooldown])

  const resetOtpState = () => {
    setOtp('')
    setOtpSent(false)
    setOtpVerified(false)
    setOtpError('')
    setOtpInfo('')
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    // Pasting a LinkedIn URL from the profile page sometimes carries a
    // stray space (e.g. "in/ username") — strip it so validation doesn't
    // fail on whitespace the user didn't intentionally type.
    const cleaned = name === 'linkedinUrl' ? cleanLinkedinUrl(value) : value
    setForm((f) => ({ ...f, [name]: cleaned }))
    setError('')
    if (name === 'email' && value !== lastOtpEmailRef.current) {
      // Any change to a verified/pending email invalidates the previous OTP state
      resetOtpState()
    }
  }

  // ── Automatically send OTP as soon as the email becomes valid ─────
  const handleEmailBlur = async () => {
    const email = form.email.trim()
    if (!email || !EMAIL_REGEX.test(email)) return
    if (otpVerified && lastOtpEmailRef.current === email) return
    if (otpSending) return

    setOtpError('')
    setOtpInfo('')
    setOtpSending(true)
    try {
      const res = await api.post('/auth/send-otp', { email })
      lastOtpEmailRef.current = email
      setOtpSent(true)
      setOtpVerified(false)
      setOtp('')
      setResendCooldown(60)
      setOtpInfo(res.data?.message || `OTP sent to ${email}`)
    } catch (err) {
      setOtpSent(false)
      setOtpError(err.response?.data?.message || 'Failed to send OTP')
    } finally {
      setOtpSending(false)
    }
  }

  const handleResendOtp = async () => {
    const email = form.email.trim()
    if (!email || !EMAIL_REGEX.test(email) || resendCooldown > 0 || otpSending) return
    setOtpError('')
    setOtpInfo('')
    setOtpSending(true)
    try {
      const res = await api.post('/auth/resend-otp', { email })
      lastOtpEmailRef.current = email
      setOtpSent(true)
      setOtpVerified(false)
      setOtp('')
      setResendCooldown(60)
      setOtpInfo(res.data?.message || `OTP resent to ${email}`)
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Failed to resend OTP')
    } finally {
      setOtpSending(false)
    }
  }

  // ── Verify OTP in real time as the user types 6 digits ────────────
  const handleOtpChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setOtp(val)
    setOtpError('')
    if (val.length === 6) verifyOtp(val)
  }

  const verifyOtp = async (code) => {
    const email = form.email.trim()
    if (!email || code.length !== 6) return
    setOtpVerifying(true)
    setOtpError('')
    try {
      const res = await api.post('/auth/verify-otp', { email, otp: code })
      if (res.data?.verified) {
        setOtpVerified(true)
        setOtpInfo('Email verified successfully')
      }
    } catch (err) {
      setOtpVerified(false)
      setOtpError(err.response?.data?.message || 'Incorrect OTP. Please try again.')
    } finally {
      setOtpVerifying(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const email = form.email.trim()
    if (!otpVerified) {
      if (!email || !EMAIL_REGEX.test(email)) {
        return setError('Please enter a valid email to verify')
      }
      if (otpSending) return
      await handleEmailBlur()
      return
    }

    if (!form.name || !form.domain || !form.email || !form.password || !form.confirmPassword || !form.linkedinUrl)
      return setError('All fields are required')
    if (form.password.length < 6)
      return setError('Password must be at least 6 characters')
    if (form.password !== form.confirmPassword)
      return setError('Passwords do not match')
    if (!LINKEDIN_REGEX.test(form.linkedinUrl.trim()))
      return setError('Please enter a valid LinkedIn profile URL')
    if (!otpVerified || lastOtpEmailRef.current !== form.email.trim())
      return setError('Please verify your email with the OTP sent to your inbox')

    setLoading(true)
    try {
      await api.post('/auth/signup', {
        name: form.name,
        domain: form.domain,
        email: form.email,
        password: form.password,
        linkedinUrl: form.linkedinUrl.trim(),
        employeeId: DOMAIN_EMP[form.domain],
      })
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
            <div style={{ position: 'relative' }}>
              <input name="email" type="email" placeholder="Enter your email"
                value={form.email} onChange={handleChange} onBlur={handleEmailBlur}
                autoComplete="email" disabled={otpVerified} />
              {otpVerified && (
                <span style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  color: 'var(--green)', fontSize: 12.5, fontWeight: 700,
                }}>✓ Verified</span>
              )}
            </div>
            {otpSending && <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 6 }}>Sending OTP…</p>}
          </div>

          {/* ── OTP verification block ── */}
          {otpSent && !otpVerified && (
            <div className="form-group" style={{
              background: '#F4F5F9', border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)', padding: '12px 14px', marginBottom: 16,
            }}>
              <label>Enter OTP</label>
              <input
                name="otp" inputMode="numeric" placeholder="6-digit code"
                value={otp} onChange={handleOtpChange}
                maxLength={6}
                style={{ letterSpacing: 4, fontWeight: 700, textAlign: 'center' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <span style={{ fontSize: 12.5, color: otpError ? 'var(--red)' : 'var(--muted)' }}>
                  {otpVerifying ? 'Verifying…' : (otpError || otpInfo || 'Check your inbox for the code')}
                </span>
                <button type="button" onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || otpSending}
                  style={{
                    background: 'none', border: 'none', cursor: resendCooldown > 0 ? 'default' : 'pointer',
                    color: resendCooldown > 0 ? 'var(--muted-soft)' : 'var(--brand-600)',
                    fontSize: 12.5, fontWeight: 600,
                  }}>
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}
          {otpVerified && (
            <div style={{
              background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid #bbf7d0',
              borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: 13, marginBottom: 16,
            }}>
              ✅ Email Verified
            </div>
          )}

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
          <div className="form-group">
            <label>Confirm Password</label>
            <input name="confirmPassword" type={showPwd ? 'text' : 'password'}
              placeholder="Re-enter your password" value={form.confirmPassword}
              onChange={handleChange} autoComplete="new-password" />
          </div>
          <div className="form-group">
            <label>LinkedIn Profile URL</label>
            <input name="linkedinUrl" placeholder="https://linkedin.com/in/your-name"
              value={form.linkedinUrl} onChange={handleChange} autoComplete="url" />
            {form.linkedinUrl && !LINKEDIN_REGEX.test(form.linkedinUrl.trim()) && (
              <p style={{ fontSize: 12.5, color: 'var(--red)', marginTop: 6 }}>
                Enter a valid LinkedIn profile URL (e.g. https://linkedin.com/in/username)
              </p>
            )}
          </div>

          {form.domain && (
            <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:'8px',
              padding:'10px 14px', fontSize:'13px', color:'#1d4ed8', marginBottom:'12px' }}>
              ✅ Your assigned employee: <strong>{DOMAIN_EMP[form.domain]}</strong> (auto-assigned)
            </div>
          )}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading || otpSending}
          >
            {loading ? 'Creating Account...' : (otpVerified ? 'Create Account' : 'Verify Email to Continue')}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/signin">Sign In</Link></p>
        <p className="auth-switch" style={{marginTop:'8px'}}>Admin? <Link to="/admin/login">Admin Login</Link></p>
      </div>
    </div>
  )
}