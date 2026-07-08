import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import './App.css'

const API = axios.create({ baseURL: 'http://localhost:8080' })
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
  /* ---- State ---- */
  const [urls, setUrls] = useState([])
  const [longUrl, setLongUrl] = useState('')
  const [expiryHours, setExpiryHours] = useState(24)
  const [loading, setLoading] = useState(false)
  const [initialLoad, setInitialLoad] = useState(true)
  const [copiedCode, setCopiedCode] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const [toasts, setToasts] = useState([])
  const [theme, setTheme] = useState(() => localStorage.getItem('shortify-theme') || 'dark')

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

  /* ---- Fetch all URLs ---- */
  const fetchAllUrls = useCallback(async () => {
    try {
      const response = await API.get('/get-all-urls')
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
    fetchAllUrls()
  }, [fetchAllUrls])

  /* ---- Shorten handler ---- */
  const handleShorten = async (e) => {
    e.preventDefault()
    if (!longUrl.trim()) return

    setLoading(true)
    try {
      const response = await API.post('/url', {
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

  /* ---- Computed stats ---- */
  const totalLinks = urls.length
  const activeLinks = urls.filter(u => u.expiryTime && new Date(u.expiryTime) > new Date()).length
  const totalClicks = urls.reduce((sum, u) => sum + (u.clickCount || 0), 0)

  return (
    <div className="app-container">
      {/* ========== NAVBAR ========== */}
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
                  // GET /get-all-urls returns just the shortCode in the shortUrl field
                  const fullShortUrl = record.shortUrl?.startsWith('http')
                    ? record.shortUrl
                    : `${BASE_URL}/${record.shortUrl}`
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

      {/* ========== FOOTER ========== */}
      <footer className="app-footer">
        Built with <span className="footer-brand">Shortify</span> — Fast expiring links
      </footer>

      {/* ========== TOASTS ========== */}
      {toasts.length > 0 && (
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
      )}
    </div>
  )
}

export default App