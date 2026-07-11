import { useState, useEffect, useCallback } from 'react'
import api from './api/axios'
import './App.css'

const BASE_URL = 'http://localhost:8080'

/* ---- Helper: time-ago formatter ---- */
function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

/* ---- Helper: format expiry remaining ---- */
function expiryRemaining(dateStr) {
  if (!dateStr) return null
  const diff = new Date(dateStr).getTime() - Date.now()
  if (diff <= 0) return null
  const hrs = Math.floor(diff / 3600000)
  const mins = Math.floor((diff % 3600000) / 60000)
  if (hrs > 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h left`
  if (hrs > 0) return `${hrs}h ${mins}m left`
  return `${mins}m left`
}

function App() {
  /* ---- Authentication State ---- */
  const [token, setToken] = useState(() => localStorage.getItem('token') || null)
  const [username, setUsername] = useState(() => localStorage.getItem('username') || null)
  const [roles, setRoles] = useState(() => {
    try { return JSON.parse(localStorage.getItem('roles') || '[]') } catch { return [] }
  })
  const isAdmin = roles.includes('ADMIN')
  const [isLoginView, setIsLoginView] = useState(true)
  const [authUserName, setAuthUserName] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  /* ---- Dashboard State ---- */
  const [urls, setUrls] = useState([])
  const [longUrl, setLongUrl] = useState('')
  const [expiryHours, setExpiryHours] = useState(24)
  const [loading, setLoading] = useState(false)
  const [initialLoad, setInitialLoad] = useState(true)
  const [copiedCode, setCopiedCode] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const [toasts, setToasts] = useState([])
  const [theme, setTheme] = useState(() => localStorage.getItem('shortify-theme') || 'dark')

  /* ---- Admin Panel State ---- */
  const [activeView, setActiveView] = useState('dashboard')
  const [adminUsers, setAdminUsers] = useState([])
  const [adminLoading, setAdminLoading] = useState(false)
  const [newAdminUsername, setNewAdminUsername] = useState('')
  const [newAdminPassword, setNewAdminPassword] = useState('')
  const [newAdminEmail, setNewAdminEmail] = useState('')
  const [createAdminLoading, setCreateAdminLoading] = useState(false)

  /* ---- Theme ---- */
  useEffect(() => {
    document.body.className = theme
    localStorage.setItem('shortify-theme', theme)
  }, [theme])

  /* ---- Toast system ---- */
  const addToast = useCallback((message, type = 'error') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type, exiting: false }])
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t))
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 300)
    }, 3500)
  }, [])

  /* ---- Handle unauthorized custom event ---- */
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUsername(null)
      setRoles([])
      setUrls([])
      setLastResult(null)
      setActiveView('dashboard')
      localStorage.removeItem('roles')
      addToast('Session expired. Please log in again.')
    }
    window.addEventListener('unauthorized', handleUnauthorized)
    return () => window.removeEventListener('unauthorized', handleUnauthorized)
  }, [addToast])

  /* ---- Process OAuth2 Redirect Parameters ---- */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthToken = params.get('token')
    const oauthUsername = params.get('username')
    const oauthRoles = params.get('roles')

    if (oauthToken && oauthUsername) {
      localStorage.setItem('token', oauthToken)
      localStorage.setItem('username', oauthUsername)
      localStorage.setItem('roles', oauthRoles || '[]')
      
      setToken(oauthToken)
      setUsername(oauthUsername)
      try {
        setRoles(JSON.parse(oauthRoles || '[]'))
      } catch {
        setRoles(['USER'])
      }
      
      // Clean up the URL parameters so they don't linger in address bar
      window.history.replaceState({}, document.title, window.location.pathname)
      addToast(`Logged in successfully with Google! Welcome ${oauthUsername}`, 'success')
    }
  }, [addToast])

  /* ---- Fetch all URLs ---- */
  const fetchAllUrls = useCallback(async () => {
    try {
      const response = await api.get('/url/get-all-urls')
      const data = Array.isArray(response.data) ? response.data : []
      setUrls(data)
    } catch (err) {
      console.error('Failed to fetch URLs:', err)
      addToast('Failed to load URLs. Is the backend running?')
    } finally {
      setInitialLoad(false)
    }
  }, [addToast])

  useEffect(() => {
    if (token) {
      fetchAllUrls()
    }
  }, [token, fetchAllUrls])

  /* ---- Fetch all users (admin) ---- */
  const fetchAllUsers = useCallback(async () => {
    setAdminLoading(true)
    try {
      const response = await api.get('/admin/all-user')
      setAdminUsers(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      console.error('Failed to fetch users:', err)
      addToast('Failed to load users.')
    } finally {
      setAdminLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    if (token && isAdmin && activeView === 'admin') {
      fetchAllUsers()
    }
  }, [token, isAdmin, activeView, fetchAllUsers])

  /* ---- Auth Submit Handler ---- */
  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    if (!authUserName.trim() || !authPassword.trim()) {
      addToast('Please enter username and password.')
      return
    }

    setAuthLoading(true)
    try {
      if (isLoginView) {
        // Login
        const response = await api.post('/public/login', {
          userName: authUserName,
          password: authPassword
        })
        const { token: jwtToken, username: uname, roles: userRoles } = response.data
        localStorage.setItem('token', jwtToken)
        localStorage.setItem('username', uname)
        localStorage.setItem('roles', JSON.stringify(userRoles || []))
        setToken(jwtToken)
        setUsername(uname)
        setRoles(userRoles || [])
        addToast(`Welcome back, ${uname}!`, 'success')
        
        setAuthUserName('')
        setAuthPassword('')
      } else {
        // Register
        await api.post('/public/create-user', {
          userName: authUserName,
          password: authPassword,
          email: authEmail
        })
        addToast('Registration successful! Please log in now.', 'success')
        setIsLoginView(true)
        setAuthEmail('')
        setAuthPassword('')
      }
    } catch (err) {
      const msg = err.response?.data || 'Authentication failed. Please check credentials.'
      addToast(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setAuthLoading(false)
    }
  }

  /* ---- Logout handler ---- */
  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('roles')
    setToken(null)
    setUsername(null)
    setRoles([])
    setUrls([])
    setLastResult(null)
    setActiveView('dashboard')
    addToast('Logged out successfully.', 'success')
  }

  /* ---- Shorten handler ---- */
  const handleShorten = async (e) => {
    e.preventDefault()
    if (!longUrl.trim()) return

    setLoading(true)
    try {
      const response = await api.post('/url/createUrl', {
        originalUrl: longUrl,
        expiryHours: expiryHours
      })

      setLastResult(response.data)
      setLongUrl('')
      setExpiryHours(24)
      addToast('Short URL created successfully!', 'success')
      await fetchAllUrls()
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to shorten URL. Check the URL and try again.'
      addToast(msg)
    } finally {
      setLoading(false)
    }
  }

  /* ---- Copy to clipboard ---- */
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedCode(id)
      setTimeout(() => setCopiedCode(null), 2000)
    })
  }

  /* ---- Admin: Promote user to admin ---- */
  const handlePromote = async (userName) => {
    try {
      await api.put(`/admin/promote/${userName}`)
      addToast(`${userName} promoted to admin!`, 'success')
      fetchAllUsers()
    } catch (err) {
      const msg = err.response?.data || 'Failed to promote user.'
      addToast(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  /* ---- Admin: Demote user from admin ---- */
  const handleDemote = async (userName) => {
    try {
      await api.put(`/admin/demote/${userName}`)
      addToast(`${userName} demoted from admin.`, 'success')
      fetchAllUsers()
    } catch (err) {
      const msg = err.response?.data || 'Failed to demote user.'
      addToast(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  /* ---- Admin: Delete user ---- */
  const handleDeleteUser = async (userName) => {
    if (!window.confirm(`Are you sure you want to delete "${userName}"? This will also delete all their URLs.`)) return
    try {
      await api.delete(`/admin/delete-user/${userName}`)
      addToast(`${userName} deleted successfully.`, 'success')
      fetchAllUsers()
    } catch (err) {
      const msg = err.response?.data || 'Failed to delete user.'
      addToast(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  /* ---- Admin: Create admin user ---- */
  const handleCreateAdmin = async (e) => {
    e.preventDefault()
    if (!newAdminUsername.trim() || !newAdminPassword.trim()) {
      addToast('Please enter username and password for the new admin.')
      return
    }
    setCreateAdminLoading(true)
    try {
      await api.post('/admin/create-admin', {
        userName: newAdminUsername,
        password: newAdminPassword,
        email: newAdminEmail
      })
      addToast(`Admin "${newAdminUsername}" created successfully!`, 'success')
      setNewAdminUsername('')
      setNewAdminPassword('')
      setNewAdminEmail('')
      fetchAllUsers()
    } catch (err) {
      const msg = err.response?.data || 'Failed to create admin.'
      addToast(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setCreateAdminLoading(false)
    }
  }

  /* ---- Computed stats ---- */
  const totalLinks = urls.length
  const activeLinks = urls.filter(u => u.expiryTime && new Date(u.expiryTime) > new Date()).length
  const totalClicks = urls.reduce((sum, u) => sum + (u.clickCount || 0), 0)

  /* ---- Render Toasts ---- */
  const renderToasts = () => (
    toasts.length > 0 && (
      <div className="toast-container">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type} ${toast.exiting ? 'toast-exit' : ''}`}
          >
            {toast.type === 'error' ? '⚠️' : '✅'} {toast.message}
          </div>
        ))}
      </div>
    )
  )

  /* ==================== AUTH VIEW ==================== */
  if (!token) {
    return (
      <div className="app-container auth-page">
        {/* Navbar */}
        <header className="navbar">
          <div className="nav-brand">
            <span className="nav-brand-icon">⚡</span>
            <span className="nav-brand-text">Shortify</span>
          </div>
          <div className="nav-actions">
            <button
              id="theme-toggle"
              className="theme-toggle"
              onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </header>

        {/* Auth Box */}
        <div className="auth-card-container">
          <div className="glass-card auth-card">
            <h2 className="auth-title">
              {isLoginView ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="auth-subtitle">
              {isLoginView ? 'Sign in to access your shortened links' : 'Get started with fast expiring links'}
            </p>

            <form onSubmit={handleAuthSubmit}>
              <div className="form-group-vertical">
                <div className="input-group">
                  <span className="input-icon">👤</span>
                  <input
                    type="text"
                    placeholder="Username"
                    value={authUserName}
                    onChange={(e) => setAuthUserName(e.target.value)}
                    required
                    autoComplete="username"
                  />
                </div>

                {!isLoginView && (
                  <div className="input-group">
                    <span className="input-icon">📧</span>
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      required
                      autoComplete="email"
                    />
                  </div>
                )}

                <div className="input-group">
                  <span className="input-icon">🔒</span>
                  <input
                    type="password"
                    placeholder="Password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>

                <button
                  type="submit"
                  className="submit-btn auth-submit-btn"
                  disabled={authLoading}
                >
                  {authLoading ? <span className="btn-spinner"></span> : (
                    <span>{isLoginView ? 'Sign In ⚡' : 'Sign Up 🚀'}</span>
                  )}
                </button>

                <div className="auth-divider">
                  <span>or</span>
                </div>

                <a
                  href="http://localhost:8080/oauth2/authorization/google"
                  className="google-btn"
                >
                  <span className="google-icon">
                    <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                    </svg>
                  </span>
                  <span>Continue with Google</span>
                </a>
              </div>
            </form>

            <div className="auth-switch">
              <span>{isLoginView ? "Don't have an account?" : "Already have an account?"}</span>
              <button
                type="button"
                className="switch-btn"
                onClick={() => {
                  setIsLoginView(!isLoginView)
                  setAuthUserName('')
                  setAuthPassword('')
                  setAuthEmail('')
                }}
              >
                {isLoginView ? 'Sign Up' : 'Sign In'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="app-footer">
          Built with <span className="footer-brand">Shortify</span> — Fast expiring links
        </footer>

        {renderToasts()}
      </div>
    )
  }

  /* ==================== DASHBOARD VIEW ==================== */
  return (
    <div className="app-container">
      {/* ========== NAVBAR ========== */}
      <header className="navbar">
        <div className="nav-brand">
          <span className="nav-brand-icon">⚡</span>
          <span className="nav-brand-text">Shortify</span>
        </div>
        <div className="nav-actions">
          {/* View Tabs (show admin tab if admin) */}
          {isAdmin && (
            <div className="nav-tabs">
              <button
                className={`nav-tab ${activeView === 'dashboard' ? 'nav-tab-active' : ''}`}
                onClick={() => setActiveView('dashboard')}
              >
                🔗 Dashboard
              </button>
              <button
                className={`nav-tab ${activeView === 'admin' ? 'nav-tab-active' : ''}`}
                onClick={() => setActiveView('admin')}
              >
                🛡️ Admin
              </button>
            </div>
          )}
          <div className="user-profile">
            <span className="user-avatar">👤</span>
            <span className="user-name">{username}</span>
            {isAdmin && <span className="admin-badge">ADMIN</span>}
          </div>
          <button onClick={handleLogout} className="logout-btn">
            🚪 Logout
          </button>
          <button
            id="theme-toggle"
            className="theme-toggle"
            onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      {/* ==================== ADMIN PANEL VIEW ==================== */}
      {activeView === 'admin' && isAdmin ? (
        <>
          {/* Admin Hero */}
          <section className="hero-section">
            <div className="hero-badge">
              <span>🛡️</span> Admin Control Panel
            </div>
            <h1 className="hero-title">
              Manage Users &<br />
              <span className="gradient-text">Assign Roles</span>
            </h1>
            <p className="hero-subtitle">
              View all registered users, promote or demote admins, and manage accounts.
            </p>
          </section>

          {/* Create Admin Form */}
          <section className="shortener-section">
            <div className="glass-card shortener-card">
              <h3 className="admin-section-title">➕ Create New Admin</h3>
              <form onSubmit={handleCreateAdmin}>
                <div className="form-row">
                  <div className="input-group">
                    <span className="input-icon">👤</span>
                    <input
                      type="text"
                      placeholder="Username"
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <span className="input-icon">📧</span>
                    <input
                      type="email"
                      placeholder="Email (optional)"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                    />
                  </div>
                  <div className="input-group">
                    <span className="input-icon">🔒</span>
                    <input
                      type="password"
                      placeholder="Password"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={createAdminLoading}
                  >
                    {createAdminLoading ? <span className="btn-spinner"></span> : (
                      <><span>🛡️</span> Create Admin</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Admin Stats */}
          <section className="stats-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{adminUsers.length}</div>
                <div className="stat-label">Total Users</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {adminUsers.filter(u => u.roles?.includes('ADMIN')).length}
                </div>
                <div className="stat-label">Admins</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {adminUsers.filter(u => !u.roles?.includes('ADMIN')).length}
                </div>
                <div className="stat-label">Regular Users</div>
              </div>
            </div>
          </section>

          {/* Users Table */}
          <section className="table-section">
            <div className="table-header">
              <h2 className="table-title">All Users</h2>
              <button className="refresh-btn" onClick={fetchAllUsers} disabled={adminLoading}>
                🔄 {adminLoading ? 'Loading...' : 'Refresh'}
              </button>
            </div>

            {adminLoading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading users...</p>
              </div>
            ) : adminUsers.length === 0 ? (
              <div className="glass-card">
                <div className="empty-state">
                  <div className="empty-icon">👥</div>
                  <h3 className="empty-title">No users found</h3>
                  <p className="empty-desc">No registered users in the system.</p>
                </div>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="url-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Roles</th>
                      <th>URLs</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.map((user, index) => {
                      const userIsAdmin = user.roles?.includes('ADMIN')
                      const isSelf = user.userName === username

                      return (
                        <tr key={user.userName || index}>
                          <td data-label="Username">
                            <span className="cell-username">
                              {user.userName}
                              {isSelf && <span className="you-badge">you</span>}
                            </span>
                          </td>
                          <td data-label="Email">
                            <span className="cell-email">{user.email || '—'}</span>
                          </td>
                          <td data-label="Roles">
                            <div className="roles-container">
                              {user.roles?.map(role => (
                                <span
                                  key={role}
                                  className={`role-pill ${role === 'ADMIN' ? 'role-admin' : 'role-user'}`}
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td data-label="URLs">
                            <span className="clicks-badge">
                              🔗 {user.userUrls?.length || 0}
                            </span>
                          </td>
                          <td data-label="Created">
                            <span className="time-ago">{timeAgo(user.createdAt)}</span>
                          </td>
                          <td data-label="Actions">
                            <div className="admin-actions">
                              {!isSelf && (
                                <>
                                  {!userIsAdmin ? (
                                    <button
                                      className="action-btn promote-btn"
                                      onClick={() => handlePromote(user.userName)}
                                      title="Promote to Admin"
                                    >
                                      ⬆️ Promote
                                    </button>
                                  ) : (
                                    <button
                                      className="action-btn demote-btn"
                                      onClick={() => handleDemote(user.userName)}
                                      title="Demote from Admin"
                                    >
                                      ⬇️ Demote
                                    </button>
                                  )}
                                  <button
                                    className="action-btn delete-btn"
                                    onClick={() => handleDeleteUser(user.userName)}
                                    title="Delete User"
                                  >
                                    🗑️ Delete
                                  </button>
                                </>
                              )}
                              {isSelf && (
                                <span className="self-label">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          {/* ========== HERO ========== */}
          <section className="hero-section">
            <div className="hero-badge">
              <span>🔗</span> Fast &amp; Trackable Short Links
            </div>
            <h1 className="hero-title">
              Shorten Your Links,<br />
              <span className="gradient-text">Track Every Click</span>
            </h1>
            <p className="hero-subtitle">
              Transform long, ugly URLs into clean, expiring short links.
              Monitor clicks in real time with built-in analytics.
            </p>
          </section>

          {/* ========== SHORTENER FORM ========== */}
          <section className="shortener-section">
            <div className="glass-card shortener-card">
              <form onSubmit={handleShorten}>
                <div className="form-row">
                  <div className="input-group">
                    <span className="input-icon">🔗</span>
                    <input
                      id="url-input"
                      type="text"
                      placeholder="Paste your long URL here..."
                      value={longUrl}
                      onChange={(e) => setLongUrl(e.target.value)}
                      required
                      autoComplete="url"
                    />
                  </div>

                  <div className="select-group">
                    <span className="select-icon">⏱️</span>
                    <select
                      id="expiry-select"
                      value={expiryHours}
                      onChange={(e) => setExpiryHours(Number(e.target.value))}
                    >
                      <option value={1}>1 Hour</option>
                      <option value={6}>6 Hours</option>
                      <option value={12}>12 Hours</option>
                      <option value={24}>1 Day</option>
                      <option value={72}>3 Days</option>
                      <option value={168}>7 Days</option>
                      <option value={720}>30 Days</option>
                    </select>
                  </div>

                  <button
                    id="shorten-btn"
                    type="submit"
                    className="submit-btn"
                    disabled={loading}
                  >
                    {loading ? <span className="btn-spinner"></span> : (
                      <>
                        <span>⚡</span> Shorten
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Success result */}
              {lastResult && (
                <div className="result-card">
                  <div className="result-label">
                    <span>✅</span> Your shortened link is ready
                  </div>
                  <div className="result-url-row">
                    <span className="result-short-url">
                      {lastResult.shortUrl}
                    </span>
                    <button
                      className={`result-copy-btn ${copiedCode === 'result' ? 'copied' : ''}`}
                      onClick={() => copyToClipboard(lastResult.shortUrl, 'result')}
                    >
                      {copiedCode === 'result' ? '✓ Copied!' : '📋 Copy'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ========== STATS BAR ========== */}
          <section className="stats-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{totalLinks}</div>
                <div className="stat-label">Total Links</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{activeLinks}</div>
                <div className="stat-label">Active</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{totalClicks}</div>
                <div className="stat-label">Total Clicks</div>
              </div>
            </div>
          </section>

          {/* ========== URL TABLE ========== */}
          <section className="table-section">
            <div className="table-header">
              <h2 className="table-title">Your Links</h2>
              <span className="table-count">
                📊 {urls.length} {urls.length === 1 ? 'link' : 'links'}
              </span>
            </div>

            {initialLoad ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading your links...</p>
              </div>
            ) : urls.length === 0 ? (
              <div className="glass-card">
                <div className="empty-state">
                  <div className="empty-icon">🔗</div>
                  <h3 className="empty-title">No links yet</h3>
                  <p className="empty-desc">
                    Shorten your first URL above to get started!
                  </p>
                </div>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="url-table">
                  <thead>
                    <tr>
                      <th>Original URL</th>
                      <th>Short Link</th>
                      <th>Clicks</th>
                      <th>Status</th>
                      <th>Expires</th>
                      <th>Created</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {urls.map((record, index) => {
                      const isActive = record.expiryTime && new Date(record.expiryTime) > new Date()
                      const fullShortUrl = record.shortUrl?.startsWith('http')
                        ? record.shortUrl
                        : `${BASE_URL}/public/${record.shortUrl}`
                      const shortCode = record.shortUrl?.startsWith('http')
                        ? record.shortUrl.split('/').pop()
                        : record.shortUrl

                      return (
                        <tr key={record.shortUrl || index}>
                          <td data-label="Original" className="cell-url" title={record.originalUrl}>
                            {record.originalUrl}
                          </td>
                          <td data-label="Short Link">
                            <span className="cell-shortcode">
                              <a
                                href={fullShortUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shortcode-link"
                              >
                                /{shortCode}
                              </a>
                            </span>
                          </td>
                          <td data-label="Clicks">
                            <span className="clicks-badge">
                              📊 {record.clickCount || 0}
                            </span>
                          </td>
                          <td data-label="Status">
                            <span className={`status-pill ${isActive ? 'status-active' : 'status-expired'}`}>
                              {isActive ? '● Live' : '○ Expired'}
                            </span>
                            {isActive && (
                              <span className="time-ago" style={{ marginLeft: '0.5rem' }}>
                                {expiryRemaining(record.expiryTime)}
                              </span>
                            )}
                          </td>
                          <td data-label="Expires">
                            <span className="time-ago">
                              {record.expiryTime
                                ? new Date(record.expiryTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                                : '—'}
                            </span>
                          </td>
                          <td data-label="Created">
                            <span className="time-ago">
                              {timeAgo(record.createdAt)}
                            </span>
                          </td>
                          <td data-label="Action">
                            <button
                              className={`copy-btn ${copiedCode === shortCode ? 'copied' : ''}`}
                              onClick={() => copyToClipboard(fullShortUrl, shortCode)}
                            >
                              {copiedCode === shortCode ? '✓ Copied' : '📋 Copy'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* ========== FOOTER ========== */}
      <footer className="app-footer">
        Built with <span className="footer-brand">Shortify</span> — Fast expiring links
      </footer>

      {renderToasts()}
    </div>
  )
}

export default App