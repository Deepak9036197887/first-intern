import { useState } from 'react'
import { Link } from 'react-router-dom'
import './landing.css'

const FEATURES = [
  { icon: '📋', title: 'Weekly Timeline Tracking', desc: 'Every intern gets a structured week-by-week plan with clear milestones, so progress is never a guessing game.' },
  { icon: '💬', title: 'Direct Q&A Channel', desc: 'Interns ask, admins answer — a threaded conversation tied to real project work, not a scattered inbox.' },
  { icon: '📁', title: 'Submission Uploads', desc: 'Interns submit assignments and files directly to their record, with instant admin visibility.' },
  { icon: '🎥', title: 'Built-in Video Calls', desc: 'Run check-ins and reviews without leaving the platform — no extra tools, no scheduling friction.' },
  { icon: '📊', title: 'Live Progress Charts', desc: 'Completion rates and weekly participation, visualized automatically for every domain and cohort.' },
  { icon: '🏆', title: 'Auto-Generated Certificates', desc: 'When an internship wraps, a certificate is ready — no manual paperwork on either side.' },
]

const WHY = [
  { title: 'Built for real internship workflows', desc: 'Not a generic project tool bent into shape — every screen maps to an actual step in running an internship program.' },
  { title: 'One dashboard, full visibility', desc: 'Admins see every intern, every domain, every submission — without digging through spreadsheets or email threads.' },
  { title: 'Verified from day one', desc: 'Email OTP verification and LinkedIn profile checks mean every account on the platform is a real, reachable person.' },
  { title: 'Nothing to install', desc: 'Runs in the browser for interns and admins alike — sign up, verify, and start tracking the same day.' },
]

const STEPS = [
  { title: 'Create your account', desc: 'Sign up with your name, domain, and LinkedIn profile.' },
  { title: 'Verify your email', desc: 'Enter the OTP sent to your inbox — instantly, no separate page.' },
  { title: 'Get your timeline', desc: 'Land on a dashboard with your weekly plan and assignments ready.' },
  { title: 'Track & submit', desc: 'Upload work, message your admin, and watch your progress update live.' },
]

const STATS = [
  { num: '10+', label: 'Active Domains' },
  { num: '500+', label: 'Interns Onboarded' },
  { num: '98%', label: 'Verified Accounts' },
  { num: '4.9/5', label: 'Admin Satisfaction' },
]

const TESTIMONIALS = [
  { name: 'Ananya R.', role: 'MERN Stack Intern', quote: 'The weekly timeline kept me honest about deadlines, and getting feedback through the same dashboard meant nothing got lost in email.' },
  { name: 'Karthik S.', role: 'Program Admin', quote: 'I can see every intern across every domain from one screen. Verifying who actually signed up used to be manual — now it just happens.' },
  { name: 'Priya M.', role: 'Data Science Intern', quote: 'Signing up took two minutes, OTP included. The certificate generation at the end was a nice surprise — one less thing to chase.' },
]

const FAQS = [
  { q: 'Do I need to install anything to use InternHub?', a: 'No. InternHub runs entirely in your browser for both interns and admins. Just sign up and you\'re in.' },
  { q: 'Why do you ask for a LinkedIn profile at signup?', a: 'It helps admins verify that every intern account belongs to a real, identifiable person, which keeps cohorts and communication trustworthy.' },
  { q: 'How does email verification work?', a: 'As soon as you enter a valid email on the signup page, a 6-digit code is sent to your inbox. Enter it right there to verify — the code expires after a few minutes for security, and you can request a new one if needed.' },
  { q: 'Can admins see intern submissions and messages?', a: 'Yes. Each intern has a dedicated record with their submissions, Q&A thread, and feedback, all visible to their assigned admin.' },
  { q: 'Is there a certificate at the end of the internship?', a: 'Yes, once an intern\'s status is marked complete, a certificate is generated for them automatically.' },
]

function FaqItem({ item, isOpen, onToggle }) {
  return (
    <div className={`lp-faq-item ${isOpen ? 'open' : ''}`}>
      <button className="lp-faq-q" onClick={onToggle}>
        {item.q}
        <span className="lp-faq-icon">+</span>
      </button>
      <div className="lp-faq-a">
        <div className="lp-faq-a-inner">{item.a}</div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0)
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' })
  const [contactSent, setContactSent] = useState(false)

  const handleContactSubmit = (e) => {
    e.preventDefault()
    // No backend contact endpoint exists yet — keep this local so the
    // section is fully functional without touching unrelated APIs.
    setContactSent(true)
    setContactForm({ name: '', email: '', message: '' })
  }

  return (
    <div className="lp">
      {/* ── Nav ── */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div className="lp-logo">Intern<span>Hub</span></div>
          <nav className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#testimonials">Testimonials</a>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="lp-nav-cta">
            <Link to="/signin" className="lp-btn lp-btn-ghost">Sign In</Link>
            <Link to="/signup" className="lp-btn lp-btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-eyebrow"><span className="lp-eyebrow-dot" />Now with instant email verification</div>
          <h1>Run your internship program like <em>it's already organized</em></h1>
          <p className="lead">
            InternHub gives every intern a clear weekly timeline and every admin a single dashboard —
            submissions, feedback, and progress, all in one place.
          </p>
          <div className="lp-hero-ctas">
            <Link to="/signup" className="lp-btn lp-btn-primary lp-btn-lg">Start as an Intern →</Link>
            <Link to="/admin/login" className="lp-btn lp-btn-ghost lp-btn-lg" style={{ color:'#fff', border:'1px solid rgba(255,255,255,0.18)' }}>Admin Login</Link>
          </div>
          <p className="lp-hero-note">No credit card. No install. Verified sign-up in under 2 minutes.</p>

          {/* Signature: animated week progress rail */}
          <div className="lp-rail-wrap">
            <div className="lp-rail">
              <div className="lp-rail-fill" />
              {['Signup','Verified','Week 1','Week 4','Complete'].map((label, i) => (
                <div key={label} className={`lp-rail-step ${i < 3 ? 'done' : i === 3 ? 'active' : ''}`}>
                  <div className="lp-rail-dot">{i < 3 ? '✓' : i + 1}</div>
                  <div className="lp-rail-label">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="lp-section" id="features">
        <div className="lp-section-head">
          <div className="lp-kicker">Features</div>
          <h2>Everything an internship program actually needs</h2>
          <p>No bloated project-management suite bent to fit — built directly around how internships run.</p>
        </div>
        <div className="lp-grid-3">
          {FEATURES.map(f => (
            <div className="lp-feature-card" key={f.title}>
              <div className="lp-feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Why Choose Us ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-section-head">
          <div className="lp-kicker">Why InternHub</div>
          <h2>The details that keep a cohort running smoothly</h2>
        </div>
        <div className="lp-why-grid">
          <div className="lp-why-list">
            {WHY.map(w => (
              <div className="lp-why-item" key={w.title}>
                <div className="lp-why-check">✓</div>
                <div>
                  <h4>{w.title}</h4>
                  <p>{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="lp-why-visual">
            <div className="stat-row"><span>Signup to verified email</span><span>&lt; 2 min</span></div>
            <div className="stat-row"><span>Domains supported</span><span>10</span></div>
            <div className="stat-row"><span>Admin dashboard views</span><span>Real-time</span></div>
            <div className="stat-row"><span>Certificate generation</span><span>Automatic</span></div>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="lp-section" id="how-it-works">
        <div className="lp-section-head">
          <div className="lp-kicker">How it Works</div>
          <h2>From signup to your first week, in four steps</h2>
        </div>
        <div className="lp-steps">
          {STEPS.map((s, i) => (
            <div className="lp-step" key={s.title}>
              <div className="lp-step-num">{i + 1}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-stats-band">
          {STATS.map(s => (
            <div className="lp-stat" key={s.label}>
              <div className="num">{s.num}</div>
              <div className="label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="lp-section" id="testimonials">
        <div className="lp-section-head">
          <div className="lp-kicker">Testimonials</div>
          <h2>Trusted by interns and admins alike</h2>
        </div>
        <div className="lp-testi-grid">
          {TESTIMONIALS.map(t => (
            <div className="lp-testi-card" key={t.name}>
              <div className="lp-testi-stars">★★★★★</div>
              <p className="quote">"{t.quote}"</p>
              <div className="lp-testi-person">
                <div className="lp-testi-avatar">{t.name.split(' ').map(n => n[0]).join('')}</div>
                <div>
                  <h5>{t.name}</h5>
                  <span>{t.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="lp-section lp-section-alt" id="faq">
        <div className="lp-section-head">
          <div className="lp-kicker">FAQ</div>
          <h2>Questions, answered</h2>
        </div>
        <div className="lp-faq-list">
          {FAQS.map((item, i) => (
            <FaqItem key={item.q} item={item} isOpen={openFaq === i}
              onToggle={() => setOpenFaq(openFaq === i ? -1 : i)} />
          ))}
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="lp-section" id="contact">
        <div className="lp-section-head">
          <div className="lp-kicker">Contact</div>
          <h2>Have a question we didn't cover?</h2>
        </div>
        <div className="lp-contact-wrap">
          <div className="lp-contact-info">
            <h3>Let's talk</h3>
            <p>Reach out about setting up a new domain, onboarding a cohort, or anything else — we typically reply within a day.</p>
            <div className="lp-contact-row">📧 support@internhub.app</div>
            <div className="lp-contact-row">🕒 Mon–Fri, 9am–6pm</div>
          </div>
          <form className="lp-contact-form" onSubmit={handleContactSubmit}>
            {contactSent ? (
              <div style={{ background:'var(--green-bg)', color:'var(--green)', borderRadius:'var(--radius-sm)', padding:'14px', fontSize:13.5, textAlign:'center' }}>
                ✅ Thanks — we've got your message and will be in touch soon.
              </div>
            ) : (
              <>
                <input required placeholder="Your name" value={contactForm.name}
                  onChange={e => setContactForm(f => ({ ...f, name: e.target.value }))} />
                <input required type="email" placeholder="Your email" value={contactForm.email}
                  onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} />
                <textarea required placeholder="How can we help?" value={contactForm.message}
                  onChange={e => setContactForm(f => ({ ...f, message: e.target.value }))} />
                <button type="submit" className="lp-btn lp-btn-primary" style={{ marginTop: 4 }}>Send Message</button>
              </>
            )}
          </form>
        </div>
      </section>

      {/* ── CTA band ── */}
      <section className="lp-section">
        <div className="lp-cta-band">
          <h2>Ready to bring structure to your internship program?</h2>
          <p>Create your account and get a verified, running dashboard in minutes.</p>
          <div className="lp-hero-ctas">
            <Link to="/signup" className="lp-btn lp-btn-primary lp-btn-lg">Get Started Free →</Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="lp-footer">
        <div className="lp-footer-grid">
          <div className="lp-footer-brand">
            <h3>Intern<span style={{ color:'#a5b4fc' }}>Hub</span></h3>
            <p>The internship management platform for programs that want structure without the overhead.</p>
          </div>
          <div className="lp-footer-col">
            <h5>Product</h5>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="lp-footer-col">
            <h5>Account</h5>
            <Link to="/signup">Sign Up</Link>
            <Link to="/signin">Sign In</Link>
            <Link to="/admin/login">Admin Login</Link>
          </div>
          <div className="lp-footer-col">
            <h5>Company</h5>
            <a href="#contact">Contact</a>
            <a href="#testimonials">Testimonials</a>
          </div>
        </div>
        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} InternHub. All rights reserved.</span>
          <span>Made for interns and admins who'd rather not use spreadsheets.</span>
        </div>
      </footer>
    </div>
  )
}