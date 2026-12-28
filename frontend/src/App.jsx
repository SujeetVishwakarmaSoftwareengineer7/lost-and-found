
import { useMemo, useState, useEffect, useCallback } from 'react'
import './app.css'

import {
  ArrowDownRight, ArrowRight, Check, CheckCircle2,
  Clock3, Compass, MapPin, MessageCircle, Search,
  ShieldCheck, Sparkles, Upload, UserRound, X,
  CheckCircle, RefreshCw, Inbox, Send, LockKeyhole
} from 'lucide-react'

// ==========================================
// PRODUCTION API CONFIGURATION
// ==========================================

const BASE_URL = 'https://lost-and-found-2-4iov.onrender.com'

const API_URL = `${BASE_URL}/api/auth`
const CLAIM_URL = `${BASE_URL}/api/claims`

// ==========================================
// HELPERS
// ==========================================

function getUserId(user) {
  return user?._id || user?.id || ''
}

function formatItem(item) {
  const owner = item.user

  return {
    id: item._id,
    status: String(item.type || '').toUpperCase(),
    title: item.title,
    location: item.location,
    time: item.createdAt
      ? new Date(item.createdAt).toLocaleString()
      : 'Recently',
    postedBy: owner?.username || 'Student',
    ownerId: owner?._id || owner || '',
    isResolved: Boolean(item.isResolved),
    color: 'sky'
  }
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  })

  const contentType = response.headers.get('content-type') || ''

  const data = contentType.includes('application/json')
    ? await response.json()
    : { message: await response.text() }

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`)
  }

  return data
}

// ==========================================
// ICON
// ==========================================

function Icon({ icon: IconComponent, size = 18, ...props }) {
  return (
    <IconComponent
      size={size}
      strokeWidth={1.8}
      aria-hidden="true"
      {...props}
    />
  )
}

// ==========================================
// MODAL
// ==========================================

function Modal({ title, eyebrow, onClose, children, wide = false }) {
  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className={`modal-box ${wide ? 'modal-wide' : ''}`}
        aria-labelledby="modal-title"
        aria-modal="true"
        role="dialog"
      >
        <button
          className="modal-close"
          aria-label="Close modal"
          onClick={onClose}
          type="button"
        >
          <Icon icon={X} size={19} />
        </button>

        {eyebrow && <p className="modal-eyebrow">{eyebrow}</p>}

        <h2 className="modal-title" id="modal-title">
          {title}
        </h2>

        {children}
      </section>
    </div>
  )
}

// ==========================================
// INPUT FIELD
// ==========================================

function Field({ label, ...props }) {
  return (
    <label className="field-label">
      <span>{label}</span>
      <input className="form-input" {...props} />
    </label>
  )
}

// ==========================================
// ITEM CARD
// ==========================================

function ItemCard({
  item,
  isOwner,
  onConnect,
  onResolve,
  resolving
}) {
  const isFound = item.status === 'FOUND'

  return (
    <article className="item-card">

      <div className="item-top">
        <span className={`status-badge ${isFound ? 'found' : 'lost'}`}>
          <span className="status-dot" />
          {item.status}
        </span>

        <span className="item-time">
          <Icon icon={Clock3} size={13} />
          {item.time}
        </span>
      </div>

      <div className={`item-image ${item.color}`}>
        <Sparkles
          className="item-image-icon"
          size={54}
          strokeWidth={1.25}
        />
      </div>

      <h3 className="item-title">{item.title}</h3>

      <p className="item-location">
        <Icon icon={MapPin} size={15} />
        {item.location}
      </p>

      <div className="item-bottom">

        <div className="item-owner">
          <span className="owner-avatar">
            <Icon icon={UserRound} size={15} />
          </span>

          <div>
            <p className="owner-name">{item.postedBy}</p>
            <p className="owner-role">
              {isOwner ? 'Your item' : 'Student'}
            </p>
          </div>
        </div>

        {item.isResolved ? (
          <span className="status-badge found">
            <CheckCircle size={13} />
            Resolved
          </span>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>

            {!isOwner && (
              <button
                className="connect-button"
                onClick={() => onConnect(item)}
                type="button"
              >
                Connect &amp; Claim
                <Icon icon={ArrowRight} size={14} />
              </button>
            )}

            {isOwner && (
              <button
                className="connect-button"
                onClick={() => onResolve(item)}
                disabled={resolving}
                type="button"
              >
                {resolving ? 'Resolving...' : 'Mark Resolved'}
                <Icon icon={CheckCircle} size={14} />
              </button>
            )}

          </div>
        )}

      </div>
    </article>
  )
}

// ==========================================
// CLAIM REQUEST CARD
// ==========================================

function ClaimCard({ claim, onUpdate, updating }) {
  const itemTitle = claim.item?.title || 'Unknown item'
  const requesterName = claim.requester?.username || 'Student'

  return (
    <article style={{
      padding: '18px',
      border: '1px solid rgba(128,128,128,0.2)',
      borderRadius: '14px',
      marginBottom: '14px',
      background: 'rgba(128,128,128,0.04)'
    }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap'
      }}>
        <strong>{itemTitle}</strong>

        <span className={`status-badge ${
          claim.status === 'accepted' ? 'found' : 'lost'
        }`}>
          {claim.status.toUpperCase()}
        </span>
      </div>

      <p style={{ margin: '12px 0 5px', fontSize: '14px' }}>
        <strong>Requested by:</strong> {requesterName}
      </p>

      <p style={{
        margin: '10px 0',
        fontSize: '14px',
        lineHeight: 1.6
      }}>
        {claim.message}
      </p>

      <p style={{
        fontSize: '12px',
        opacity: 0.65,
        marginBottom: '14px'
      }}>
        {claim.createdAt
          ? new Date(claim.createdAt).toLocaleString()
          : ''}
      </p>

      {claim.status === 'pending' && (
        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap'
        }}>

          <button
            className="primary-button"
            disabled={updating}
            onClick={() => onUpdate(claim._id, 'accepted')}
            type="button"
          >
            <Icon icon={CheckCircle} size={15} />
            Accept
          </button>

          <button
            className="nav-text-button"
            disabled={updating}
            onClick={() => onUpdate(claim._id, 'rejected')}
            type="button"
          >
            <Icon icon={X} size={15} />
            Reject
          </button>

        </div>
      )}

    </article>
  )
}

// ==========================================
// MAIN APP
// ==========================================

function App() {

  const [items, setItems] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)

  const [authMode, setAuthMode] = useState('Login')
  const [user, setUser] = useState(null)

  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [authChecking, setAuthChecking] = useState(true)

  const [fetchingItems, setFetchingItems] = useState(false)
  const [resolvingId, setResolvingId] = useState(null)

  // CLAIM STATES

  const [selectedItem, setSelectedItem] = useState(null)
  const [claimMessage, setClaimMessage] = useState('')
  const [claimSubmitting, setClaimSubmitting] = useState(false)

  const [claims, setClaims] = useState([])
  const [claimsLoading, setClaimsLoading] = useState(false)
  const [updatingClaimId, setUpdatingClaimId] = useState(null)

  // NOTIFICATION

  function showNotice(message) {
    setNotice(message)
  }

  useEffect(() => {
    if (!notice) return

    const timer = window.setTimeout(() => {
      setNotice('')
    }, 3200)

    return () => window.clearTimeout(timer)
  }, [notice])

  // FETCH ITEMS

  const fetchItems = useCallback(async () => {
    setFetchingItems(true)

    try {
      const data = await apiRequest(`${API_URL}/getallitem`)
      setItems((data.items || []).map(formatItem))
    } catch (error) {
      console.error('Fetch Items Error:', error)
      showNotice(error.message)
    } finally {
      setFetchingItems(false)
    }
  }, [])

  // CHECK USER

  const checkUser = useCallback(async () => {
    try {
      const data = await apiRequest(`${API_URL}/me`)
      setUser(data.user || null)
    } catch {
      setUser(null)
    } finally {
      setAuthChecking(false)
    }
  }, [])

  useEffect(() => {
    checkUser()
    fetchItems()
  }, [checkUser, fetchItems])

  // SEARCH AND FILTER

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase()

    return items.filter((item) => {
      const matchesFilter =
        activeFilter === 'All' ||
        item.status === activeFilter.toUpperCase()

      const matchesSearch =
        !query ||
        `${item.title} ${item.location} ${item.status}`
          .toLowerCase()
          .includes(query)

      return matchesFilter && matchesSearch
    })
  }, [items, activeFilter, search])

  // LOGIN AND REGISTER

  async function handleAuthSubmit(event) {
    event.preventDefault()

    if (loading) return

    setLoading(true)

    try {
      const formData = new FormData(event.currentTarget)

      const email = String(formData.get('email') || '').trim()
      const password = String(formData.get('password') || '')
      const username = String(formData.get('username') || '').trim()

      const isRegister = authMode === 'Register'
      const payload = { email, password }

      if (isRegister) {
        payload.username = username
      }

      const data = await apiRequest(
        `${API_URL}/${isRegister ? 'register' : 'login'}`,
        {
          method: 'POST',
          body: JSON.stringify(payload)
        }
      )

      setUser(data.user)
      setModal(null)

      showNotice(data.message || 'Authentication successful')

      await fetchItems()

    } catch (error) {
      console.error('Authentication Error:', error)
      showNotice(error.message)
    } finally {
      setLoading(false)
    }
  }

  // LOGOUT

  async function handleLogout() {
    try {
      const data = await apiRequest(`${API_URL}/logout`, {
        method: 'POST'
      })

      setUser(null)
      setClaims([])
      setModal(null)

      showNotice(data.message || 'Logged out successfully')

    } catch (error) {
      showNotice(error.message)
    }
  }

  // CREATE ITEM

  async function handleReportSubmit(event) {
    event.preventDefault()

    if (!user) {
      setAuthMode('Login')
      setModal({ type: 'auth' })
      showNotice('Please login before reporting an item')
      return
    }

    if (loading) return

    setLoading(true)

    try {
      const formData = new FormData(event.currentTarget)

      const title = String(formData.get('title') || '').trim()
      const location = String(formData.get('location') || '').trim()
      const status = String(formData.get('status') || '')
      const secretquestion = String(
        formData.get('question') || ''
      ).trim()

      const data = await apiRequest(`${API_URL}/createitem`, {
        method: 'POST',
        body: JSON.stringify({
          type: status,
          title,
          location,
          secretquestion
        })
      })

      setModal(null)
      setActiveFilter('All')
      setSearch('')

      await fetchItems()

      showNotice(data.message || 'Item created successfully')

      const photo = formData.get('photo')

      if (photo instanceof File && photo.size > 0) {
        showNotice('Item posted. Photo upload is not connected yet.')
      }

    } catch (error) {
      console.error('Create Item Error:', error)
      showNotice(error.message)
    } finally {
      setLoading(false)
    }
  }

  // RESOLVE ITEM

  async function handleResolve(item) {
    if (!user) {
      setAuthMode('Login')
      setModal({ type: 'auth' })
      showNotice('Please login first')
      return
    }

    if (resolvingId) return

    const confirmed = window.confirm(
      `Are you sure you want to mark "${item.title}" as resolved?`
    )

    if (!confirmed) return

    setResolvingId(item.id)

    try {
      const data = await apiRequest(
        `${API_URL}/resolveitem/${item.id}`,
        { method: 'PATCH' }
      )

      await fetchItems()
      showNotice(data.message || 'Item resolved successfully')

    } catch (error) {
      showNotice(error.message)
    } finally {
      setResolvingId(null)
    }
  }

  // CONNECT & CLAIM

  function handleConnect(item) {
    if (!user) {
      setAuthMode('Login')
      setModal({ type: 'auth' })
      showNotice('Please login to continue')
      return
    }

    setSelectedItem(item)
    setClaimMessage('')
    setModal({ type: 'claim' })
  }

  // SUBMIT CLAIM

  async function handleClaimSubmit(event) {
    event.preventDefault()

    if (!selectedItem || claimSubmitting) return

    if (claimMessage.trim().length < 10) {
      showNotice('Please write at least 10 characters')
      return
    }

    setClaimSubmitting(true)

    try {
      const data = await apiRequest(`${CLAIM_URL}/create`, {
        method: 'POST',
        body: JSON.stringify({
          itemId: selectedItem.id,
          message: claimMessage.trim()
        })
      })

      setModal(null)
      setSelectedItem(null)
      setClaimMessage('')

      showNotice(data.message || 'Claim request submitted')

    } catch (error) {
      console.error('Claim Submit Error:', error)
      showNotice(error.message)
    } finally {
      setClaimSubmitting(false)
    }
  }

  // FETCH OWNER CLAIMS

  async function fetchOwnerClaims() {
    setClaimsLoading(true)

    try {
      const data = await apiRequest(`${CLAIM_URL}/my-requests`)
      setClaims(data.claims || [])

    } catch (error) {
      console.error('Fetch Claims Error:', error)
      showNotice(error.message)
    } finally {
      setClaimsLoading(false)
    }
  }

  // OPEN OWNER DASHBOARD

  async function openClaimsDashboard() {
    if (!user) {
      setAuthMode('Login')
      setModal({ type: 'auth' })
      showNotice('Please login first')
      return
    }

    setModal({ type: 'claims' })
    await fetchOwnerClaims()
  }

  // ACCEPT / REJECT CLAIM

  async function handleClaimStatus(claimId, status) {
    if (updatingClaimId) return

    const action = status === 'accepted' ? 'accept' : 'reject'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this claim?`
    )

    if (!confirmed) return

    setUpdatingClaimId(claimId)

    try {
      const data = await apiRequest(
        `${CLAIM_URL}/${claimId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status })
        }
      )

      showNotice(data.message || `Claim ${status}`)

      await Promise.all([
        fetchOwnerClaims(),
        fetchItems()
      ])

    } catch (error) {
      console.error('Update Claim Error:', error)
      showNotice(error.message)
    } finally {
      setUpdatingClaimId(null)
    }
  }

  // HOW IT WORKS

  const steps = [
    {
      number: '01',
      title: 'Post Lost or Found',
      copy: 'Share item details and location in seconds.',
      icon: Sparkles
    },
    {
      number: '02',
      title: 'Send a Claim Request',
      copy: 'Explain why you believe the item belongs to you.',
      icon: LockKeyhole
    },
    {
      number: '03',
      title: 'Connect Safely',
      copy: 'The owner reviews your request and responds.',
      icon: MessageCircle
    }
  ]

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="app">

      <div className="background-glow">
        <div className="glow-one" />
        <div className="glow-two" />
      </div>

      {/* NAVBAR */}

      <header className="navbar">
        <nav className="nav-inner">

          <a className="brand" href="#top">
            <span className="brand-icon">
              <Icon icon={Compass} size={19} />
            </span>

            <span className="brand-name">
              Lost <span>&amp;</span> Found
            </span>

            <span className="campus-tag">
              Campus exclusive
            </span>
          </a>

          <div className="nav-actions">

            {user && (
              <button
                className="nav-text-button"
                onClick={openClaimsDashboard}
                type="button"
              >
                <Icon icon={Inbox} size={15} />
                My Requests
              </button>
            )}

            <button
              className="primary-button report-button"
              onClick={() => setModal({ type: 'report' })}
              type="button"
            >
              <span className="plus">+</span>
              Report Item
            </button>

            {authChecking ? (
              <span className="nav-user">Checking...</span>
            ) : user ? (
              <>
                <span className="nav-user">
                  <span />
                  {user.username}
                </span>

                <button
                  className="nav-text-button"
                  onClick={handleLogout}
                  type="button"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  className="nav-text-button"
                  onClick={() => {
                    setAuthMode('Login')
                    setModal({ type: 'auth' })
                  }}
                  type="button"
                >
                  Login
                </button>

                <button
                  className="register-button"
                  onClick={() => {
                    setAuthMode('Register')
                    setModal({ type: 'auth' })
                  }}
                  type="button"
                >
                  Register
                </button>
              </>
            )}

          </div>
        </nav>
      </header>

      {/* MAIN */}

      <main className="main-container" id="top">

        {/* HERO */}

        <section className="hero">

          <div className="hero-tag">
            <Icon icon={Sparkles} size={14} />
            A little campus kindness goes a long way
          </div>

          <h1>
            Lost something?
            <span> You’re in the right place.</span>
          </h1>

          <p className="hero-description">
            Reconnecting campus peers with their lost belongings—safely,
            without sharing phone numbers.
          </p>

          <div className="search-area">

            <label className="search-box">
              <Icon icon={Search} size={18} />

              <input
                aria-label="Search lost and found items"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search charger, ID card, notes..."
                type="search"
                value={search}
              />
            </label>

            <div className="filter-group" aria-label="Filter items" role="group">

              {['All', 'Lost', 'Found'].map((filter) => (
                <button
                  aria-pressed={activeFilter === filter}
                  className={activeFilter === filter ? 'active' : ''}
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  type="button"
                >
                  {filter}
                </button>
              ))}

            </div>
          </div>

          <div className="trust-line">
            <Icon icon={ShieldCheck} size={15} />

            Trusted by your campus community

            <span className="trust-separator" />

            <a href="#how-it-works">
              How it works
              <Icon icon={ArrowDownRight} size={13} />
            </a>
          </div>

        </section>

        {/* STEPS */}

        <section className="steps-section" id="how-it-works">

          <div className="section-mini-heading">
            <h2>A good thing, made easy</h2>
            <span />
            <p>3 simple steps</p>
          </div>

          <div className="steps-grid">

            {steps.map((step) => (
              <div className="step-card" key={step.number}>

                <span className="step-icon">
                  <Icon icon={step.icon} size={18} />
                </span>

                <div className="step-content">
                  <div>
                    <span className="step-number">{step.number}</span>
                    <h3>{step.title}</h3>
                  </div>

                  <p>{step.copy}</p>
                </div>

              </div>
            ))}

          </div>
        </section>

        {/* CAMPUS FEED */}

        <section className="feed-section" aria-labelledby="feed-title">

          <div className="feed-heading">

            <div>
              <p>The campus feed</p>
              <h2 id="feed-title">Recently posted</h2>
            </div>

            <span>
              {visibleItems.length}{' '}
              {visibleItems.length === 1 ? 'item' : 'items'}
            </span>

          </div>

          {fetchingItems && (
            <p style={{ textAlign: 'center', padding: '15px' }}>
              <Icon icon={RefreshCw} size={15} />
              Loading items...
            </p>
          )}

          {!fetchingItems && visibleItems.length > 0 ? (

            <div className="items-grid">

              {visibleItems.map((item) => {
                const isOwner =
                  Boolean(user) &&
                  String(item.ownerId) === String(getUserId(user))

                return (
                  <ItemCard
                    item={item}
                    key={item.id}
                    isOwner={isOwner}
                    resolving={resolvingId === item.id}
                    onConnect={handleConnect}
                    onResolve={handleResolve}
                  />
                )
              })}

            </div>

          ) : !fetchingItems ? (

            <div className="empty-state">
              <Icon icon={Search} size={24} />

              <h3>No matches just yet</h3>

              <p>
                Try a different search or switch the filter.
              </p>
            </div>

          ) : null}

        </section>

        {/* FOOTER */}

        <footer className="footer">
          <p>Made with care for the campus community.</p>

          <p>
            <ShieldCheck size={14} />
            Your contact details stay private.
          </p>
        </footer>

      </main>

      {/* AUTH MODAL */}

      {modal?.type === 'auth' && (

        <Modal
          eyebrow="Your campus, together"
          onClose={() => setModal(null)}
          title={
            authMode === 'Login'
              ? 'Welcome back'
              : 'Join your campus'
          }
        >

          <div className="auth-tabs">

            {['Login', 'Register'].map((mode) => (
              <button
                className={authMode === mode ? 'selected' : ''}
                key={mode}
                onClick={() => setAuthMode(mode)}
                type="button"
              >
                {mode}
              </button>
            ))}

          </div>

          <form className="form-stack" onSubmit={handleAuthSubmit}>

            {authMode === 'Register' && (
              <Field
                label="Username"
                name="username"
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            )}

            <Field
              autoComplete="email"
              label="Campus email"
              name="email"
              placeholder="you@university.edu"
              required
              type="email"
            />

            <Field
              autoComplete={
                authMode === 'Login'
                  ? 'current-password'
                  : 'new-password'
              }
              label="Password"
              name="password"
              placeholder="Enter your password"
              required
              type="password"
              minLength={8}
            />

            <button
              className="primary-button submit-button"
              type="submit"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : authMode === 'Login'
                  ? 'Login to your account'
                  : 'Create campus account'
              }

              {!loading && <Icon icon={ArrowRight} size={16} />}
            </button>

          </form>

          <p className="modal-note">
            <ShieldCheck size={14} />
            Your details stay private to the campus community.
          </p>

        </Modal>
      )}

      {/* REPORT MODAL */}

      {modal?.type === 'report' && (

        <Modal
          eyebrow="Help a campus peer"
          onClose={() => setModal(null)}
          title="Report an item"
          wide
        >

          <form className="form-stack" onSubmit={handleReportSubmit}>

            <div>
              <span className="form-heading">
                I'm reporting a
              </span>

              <div className="status-options">

                {['LOST', 'FOUND'].map((status) => (
                  <label
                    className={status.toLowerCase()}
                    key={status}
                  >
                    <input
                      defaultChecked={status === 'FOUND'}
                      name="status"
                      type="radio"
                      value={status}
                    />

                    <span>
                      {status === 'FOUND' ? 'Found item' : 'Lost item'}
                    </span>
                  </label>
                ))}

              </div>
            </div>

            <Field
              label="What is the item?"
              name="title"
              placeholder="e.g. Blue water bottle"
              required
            />

            <Field
              label="Where was it lost or found?"
              name="location"
              placeholder="e.g. North Library, 2nd floor"
              required
            />

            <label className="field-label">
              <span>
                Secret question
                <small> (used to verify ownership)</small>
              </span>

              <input
                className="form-input"
                name="question"
                placeholder="e.g. What sticker is on the bottle?"
                required
              />
            </label>

            <label className="upload-box">

              <span className="upload-icon">
                <Icon icon={Upload} size={17} />
              </span>

              <span className="upload-copy">
                <strong>Add a photo (optional)</strong>
                <small>
                  Photo upload requires backend storage setup.
                </small>
              </span>

              <input
                accept="image/*"
                name="photo"
                type="file"
              />

            </label>

            <button
              className="primary-button submit-button"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Posting...' : 'Post to campus feed'}
              {!loading && <Icon icon={ArrowRight} size={16} />}
            </button>

          </form>

          <p className="bottom-note">
            No phone numbers shared. Just neighbors helping neighbors.
          </p>

        </Modal>
      )}

      {/* CLAIM MODAL */}

      {modal?.type === 'claim' && selectedItem && (

        <Modal
          eyebrow="Connect with the item owner"
          onClose={() => {
            setModal(null)
            setSelectedItem(null)
          }}
          title="Submit a claim request"
        >

          <div style={{
            padding: '14px',
            borderRadius: '12px',
            background: 'rgba(128,128,128,0.08)',
            marginBottom: '18px'
          }}>
            <strong>{selectedItem.title}</strong>

            <p style={{
              fontSize: '13px',
              marginTop: '6px',
              opacity: 0.7
            }}>
              <Icon icon={MapPin} size={13} />
              {' '}{selectedItem.location}
            </p>

            <p style={{
              fontSize: '13px',
              marginTop: '5px',
              opacity: 0.7
            }}>
              Posted by {selectedItem.postedBy}
            </p>
          </div>

          <form className="form-stack" onSubmit={handleClaimSubmit}>

            <label className="field-label">
              <span>Why do you believe this item belongs to you?</span>

              <textarea
                className="form-input"
                rows={5}
                maxLength={500}
                minLength={10}
                placeholder="Describe identifying details that only the owner would know..."
                value={claimMessage}
                onChange={(event) => setClaimMessage(event.target.value)}
                required
                style={{ resize: 'vertical' }}
              />
            </label>

            <p style={{
              fontSize: '12px',
              opacity: 0.6,
              textAlign: 'right'
            }}>
              {claimMessage.length}/500 characters
            </p>

            <button
              className="primary-button submit-button"
              type="submit"
              disabled={claimSubmitting || claimMessage.trim().length < 10}
            >
              {claimSubmitting ? 'Submitting...' : 'Send Claim Request'}
              {!claimSubmitting && <Icon icon={Send} size={15} />}
            </button>

          </form>

          <p className="modal-note">
            <ShieldCheck size={14} />
            Your request will be visible to the item owner.
          </p>

        </Modal>
      )}

      {/* OWNER CLAIM DASHBOARD */}

      {modal?.type === 'claims' && (

        <Modal
          eyebrow="Manage your received requests"
          onClose={() => setModal(null)}
          title="My Claim Requests"
          wide
        >

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '20px'
          }}>
            <p style={{ fontSize: '13px', opacity: 0.7 }}>
              Requests received for your items
            </p>

            <button
              className="nav-text-button"
              onClick={fetchOwnerClaims}
              disabled={claimsLoading}
              type="button"
            >
              <Icon icon={RefreshCw} size={14} />
              Refresh
            </button>
          </div>

          {claimsLoading ? (

            <p style={{ textAlign: 'center', padding: '25px' }}>
              <Icon icon={RefreshCw} size={17} />
              Loading requests...
            </p>

          ) : claims.length > 0 ? (

            <div>
              {claims.map((claim) => (
                <ClaimCard
                  key={claim._id}
                  claim={claim}
                  onUpdate={handleClaimStatus}
                  updating={updatingClaimId === claim._id}
                />
              ))}
            </div>

          ) : (

            <div className="empty-state">
              <Icon icon={Inbox} size={25} />

              <h3>No claim requests yet</h3>

              <p>
                Requests from students will appear here.
              </p>
            </div>

          )}

        </Modal>
      )}

      {/* NOTIFICATION */}

      {notice && (

        <div className="notification" role="status">

          <Icon icon={CheckCircle2} size={17} />

          {notice}

          <Icon
            icon={Check}
            size={14}
            className="notification-check"
          />

        </div>

      )}

    </div>
  )
}

export default App
