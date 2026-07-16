// server/middleware/auth.js  ← REPLACE your existing file

const jwt = require('jsonwebtoken')

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' })
    }

    const token   = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // ✅ Always set role — this was causing 403 on feedback/admin routes
    req.user = {
      id:         decoded.id || decoded._id || decoded.userId,
      _id:        decoded.id || decoded._id || decoded.userId,
      role:       decoded.role || 'intern',
      employeeId: decoded.employeeId || null,
      domain:     decoded.domain     || null,
      email:      decoded.email      || null,
      name:       decoded.name       || null,
    }
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

const adminOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' })
  if (req.user.role !== 'admin' && req.user.role !== 'employee') {
    return res.status(403).json({ message: 'Access denied: Admins only' })
  }
  next()
}

const internOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' })
  if (req.user.role !== 'intern') {
    return res.status(403).json({ message: 'Access denied: Interns only' })
  }
  next()
}

module.exports = { protect, adminOnly, internOnly }
