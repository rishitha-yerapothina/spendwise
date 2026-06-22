import { useState, useEffect } from 'react'
import './App.css'

/* ── localStorage helpers ─────────────────────────────── */
const USERS_KEY = 'sw_users'
const SESSION_KEY = 'sw_session'
const TX_KEY = e => `sw_tx_${e}`

const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
const saveUsers = u => localStorage.setItem(USERS_KEY, JSON.stringify(u))
const getTx = e => JSON.parse(localStorage.getItem(TX_KEY(e)) || '[]')
const saveTx = (e, t) => localStorage.setItem(TX_KEY(e), JSON.stringify(t))

const fmt = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n)
const fmtDate = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/* ── Auth ─────────────────────────────────────────────── */
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')

  const set = e => { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setError('') }

  function submit(e) {
    e.preventDefault()
    const users = getUsers()
    if (mode === 'signup') {
      if (!form.name.trim()) return setError('Full name is required.')
      if (!/\S+@\S+\.\S+/.test(form.email)) return setError('Enter a valid email address.')
      if (form.password.length < 6) return setError('Password must be at least 6 characters.')
      if (form.password !== form.confirm) return setError('Passwords do not match.')
      if (users.find(u => u.email === form.email)) return setError('This email is already registered.')
      const u = { name: form.name.trim(), email: form.email.trim(), password: form.password }
      saveUsers([...users, u])
      localStorage.setItem(SESSION_KEY, JSON.stringify(u))
      onLogin(u)
    } else {
      const u = users.find(u => u.email === form.email && u.password === form.password)
      if (!u) return setError('Incorrect email or password.')
      localStorage.setItem(SESSION_KEY, JSON.stringify(u))
      onLogin(u)
    }
  }

  const toggle = () => { setMode(m => m === 'login' ? 'signup' : 'login'); setError('') }

  return (
    <div className="auth-bg">
      {/* Left panel */}
      <div className="auth-panel-left">
        <div className="auth-left-brand">
          <div className="logo-row">
            <div className="logo-icon-wrap">💼</div>
            <span className="logo-name">SpendWise</span>
          </div>
          <div className="auth-left-headline">
            <h2>Take control of your finances</h2>
            <p>Track income, expenses, and savings all in one beautifully simple dashboard.</p>
          </div>
        </div>
        <div className="auth-left-features">
          {[
            ['📊', 'Real-time balance & spending insights'],
            ['🔒', 'Your data stays private, stored locally'],
            ['📱', 'Works on desktop, tablet and mobile'],
          ].map(([icon, text]) => (
            <div className="auth-feature-row" key={text}>
              <div className="auth-feature-dot">{icon}</div>
              <span className="auth-feature-text">{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="auth-panel-right">
        <div className="auth-form-wrap">
          <h2 className="auth-form-title">{mode === 'login' ? 'Sign in to SpendWise' : 'Create your account'}</h2>
          <p className="auth-form-sub">{mode === 'login' ? 'Welcome back. Enter your credentials to continue.' : 'Get started — it takes less than a minute.'}</p>

          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <div className="field">
                <label>Full Name</label>
                <input name="name" value={form.name} onChange={set} placeholder="Jane Smith" autoFocus />
              </div>
            )}
            <div className="field">
              <label>Email Address</label>
              <input name="email" type="email" value={form.email} onChange={set} placeholder="jane@example.com" autoFocus={mode === 'login'} />
            </div>
            <div className="field">
              <label>Password</label>
              <input name="password" type="password" value={form.password} onChange={set} placeholder="••••••••" />
            </div>
            {mode === 'signup' && (
              <div className="field">
                <label>Confirm Password</label>
                <input name="confirm" type="password" value={form.confirm} onChange={set} placeholder="••••••••" />
              </div>
            )}
            {error && <div className="auth-error">{error}</div>}
            <button type="submit" className="btn-primary btn-full">
              {mode === 'login' ? 'Sign In →' : 'Create Account →'}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button className="link-btn" onClick={toggle}>{mode === 'login' ? 'Sign up free' : 'Sign in'}</button>
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── Sidebar config ───────────────────────────────────── */
const NAV = [
  { id: 'Dashboard',    icon: '⊞',  label: 'Dashboard' },
  { id: 'Transactions', icon: '↕',  label: 'Transactions' },
  { id: 'Reports',      icon: '◑',  label: 'Reports' },
  { id: 'Analytics',    icon: '∿',  label: 'Analytics' },
]
const SETTINGS_NAV = [
  { id: 'Settings', icon: '⚙', label: 'Settings' },
]

/* ── Main App ─────────────────────────────────────────── */
export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null }
  })
  const [transactions, setTransactions] = useState(() => user ? getTx(user.email) : [])
  const [page, setPage] = useState('Dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [toast, setToast] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  // Transactions page state
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('newest')

  // Add form state
  const [addForm, setAddForm] = useState({ description: '', amount: '', type: 'expense' })
  const [addError, setAddError] = useState('')

  useEffect(() => { if (user) saveTx(user.email, transactions) }, [transactions, user])

  function pushToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  function login(u) { setUser(u); setTransactions(getTx(u.email)) }
  function logout()  { localStorage.removeItem(SESSION_KEY); setUser(null); setTransactions([]) }

  if (!user) return <AuthScreen onLogin={login} />

  /* Derived totals */
  const income  = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
  const balance = income - expense
  const savingsRate = income > 0 ? Math.round((balance / income) * 100) : 0

  /* Add transaction */
  function addTx(e) {
    e.preventDefault()
    if (!addForm.description.trim()) return setAddError('Description is required.')
    const raw = parseFloat(addForm.amount)
    if (isNaN(raw) || raw <= 0) return setAddError('Enter a positive number for the amount.')
    const amount = addForm.type === 'income' ? raw : -raw
    const tx = { id: Date.now(), description: addForm.description.trim(), amount, date: new Date().toISOString() }
    setTransactions(prev => [tx, ...prev])
    setAddForm({ description: '', amount: '', type: 'expense' })
    setAddError('')
    setShowAddModal(false)
    pushToast('Transaction added successfully')
  }

  /* Delete */
  function deleteTx(id) {
    setTransactions(prev => prev.filter(t => t.id !== id))
    setDeleteId(null)
    pushToast('Transaction deleted', 'info')
  }

  /* Filtered list */
  const filtered = transactions
    .filter(t => filter === 'all' || (filter === 'income' ? t.amount > 0 : t.amount < 0))
    .filter(t => t.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) =>
      sort === 'newest' ? b.id - a.id :
      sort === 'oldest' ? a.id - b.id :
      Math.abs(b.amount) - Math.abs(a.amount)
    )

  /* Monthly chart data */
  const monthMap = {}
  transactions.forEach(t => {
    const key = new Date(t.date).toLocaleString('default', { month: 'short', year: '2-digit' })
    if (!monthMap[key]) monthMap[key] = { inc: 0, exp: 0 }
    if (t.amount > 0) monthMap[key].inc += t.amount
    else monthMap[key].exp += Math.abs(t.amount)
  })
  const months = Object.entries(monthMap).slice(-6)
  const maxMonth = Math.max(...months.flatMap(([, v]) => [v.inc, v.exp]), 1)

  /* Category data */
  const catMap = {}
  transactions.filter(t => t.amount < 0).forEach(t => {
    const cat = t.description.split(' ')[0]
    catMap[cat] = (catMap[cat] || 0) + Math.abs(t.amount)
  })
  const topCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const maxCat = topCats[0]?.[1] || 1

  const pageTitle = {
    Dashboard: 'Dashboard', Transactions: 'Transactions',
    Reports: 'Reports', Analytics: 'Analytics', Settings: 'Settings'
  }[page]

  const pageSubtitle = {
    Dashboard: `Good day, ${user.name.split(' ')[0]}`,
    Transactions: `${transactions.length} total records`,
    Reports: 'Spending breakdown & summary',
    Analytics: 'Financial insights',
    Settings: 'Account & preferences'
  }[page]

  /* ── Pages ── */

  function DashboardPage() {
    return (
      <div className="page">
        <div className="page-hd">
          <div className="page-hd-left">
            <h1>Overview</h1>
            <p>Here's what's happening with your money.</p>
          </div>
          <button className="btn-primary" onClick={() => setShowAddModal(true)}>+ Add Transaction</button>
        </div>

        {/* KPIs */}
        <div className="kpi-grid">
          {[
            { label: 'Current Balance', value: fmt(balance), color: 'blue',  icon: '💰', neg: balance < 0, trend: `${transactions.length} transactions total` },
            { label: 'Total Income',    value: fmt(income),  color: 'green', icon: '📈', trend: `${transactions.filter(t=>t.amount>0).length} income entries` },
            { label: 'Total Expenses',  value: fmt(expense), color: 'red',   icon: '📉', trend: `${transactions.filter(t=>t.amount<0).length} expense entries` },
            { label: 'Savings Rate',    value: `${savingsRate}%`, color: 'amber', icon: '🎯', trend: income > 0 ? `${fmt(balance)} saved` : 'No income recorded' },
          ].map(k => (
            <div key={k.label} className={`kpi-card ${k.color}`}>
              <div className="kpi-top">
                <span className="kpi-label">{k.label}</span>
                <div className={`kpi-icon ${k.color}`}>{k.icon}</div>
              </div>
              <div className={`kpi-value${k.neg ? ' neg' : ''}`}>{k.value}</div>
              <div className="kpi-trend">{k.trend}</div>
            </div>
          ))}
        </div>

        {/* Chart + Recent */}
        <div className="two-col">
          <div className="card">
            <div className="card-hd">
              <h3>Monthly Cash Flow</h3>
              <span className="pill">Last 6 months</span>
            </div>
            {months.length === 0
              ? <div className="empty-chart"><span>📊</span>Add transactions to see your chart</div>
              : <>
                  <div className="bar-chart-wrap">
                    {months.map(([m, v]) => (
                      <div key={m} className="bc-group">
                        <div className="bc-bars">
                          <div className="bc-bar inc" style={{ height: `${(v.inc / maxMonth) * 140}px` }} title={`Income: ${fmt(v.inc)}`} />
                          <div className="bc-bar exp" style={{ height: `${(v.exp / maxMonth) * 140}px` }} title={`Expense: ${fmt(v.exp)}`} />
                        </div>
                        <span className="bc-label">{m.split(' ')[0]}</span>
                      </div>
                    ))}
                  </div>
                  <div className="chart-legend">
                    <span><i className="legend-dot" style={{background:'var(--brand)'}} />Income</span>
                    <span><i className="legend-dot" style={{background:'#fca5a5'}} />Expenses</span>
                  </div>
                </>}
          </div>

          <div className="card">
            <div className="card-hd">
              <h3>Recent Activity</h3>
              <button className="link-btn" onClick={() => setPage('Transactions')}>View all</button>
            </div>
            <div className="tx-list">
              {transactions.length === 0
                ? <div className="empty-state"><span>💳</span>No transactions yet</div>
                : transactions.slice(0, 6).map(t => (
                    <div key={t.id} className="tx-row">
                      <div className={`tx-avatar ${t.amount > 0 ? 'inc' : 'exp'}`}>{t.amount > 0 ? '↑' : '↓'}</div>
                      <div className="tx-body">
                        <div className="tx-desc">{t.description}</div>
                        <div className="tx-meta">{fmtDate(t.date)}</div>
                      </div>
                      <span className={`tx-amt ${t.amount > 0 ? 'pos' : 'neg'}`}>
                        {t.amount > 0 ? '+' : ''}{fmt(t.amount)}
                      </span>
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  function TransactionsPage() {
    return (
      <div className="page">
        <div className="page-hd">
          <div className="page-hd-left">
            <h1>Transactions</h1>
            <p>{transactions.length} total records</p>
          </div>
          <button className="btn-primary" onClick={() => setShowAddModal(true)}>+ Add Transaction</button>
        </div>

        <div className="card">
          <div className="tx-toolbar">
            <div className="search-wrap">
              <span className="search-icon">🔍</span>
              <input className="search-box" placeholder="Search transactions…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="seg-ctrl">
              {['all','income','expense'].map(f => (
                <button key={f} className={`seg-btn ${filter===f?'active':''}`} onClick={() => setFilter(f)}>
                  {f.charAt(0).toUpperCase()+f.slice(1)}
                </button>
              ))}
            </div>
            <select className="sort-sel" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount">By amount</option>
            </select>
          </div>

          {filtered.length === 0
            ? <div className="empty-state"><span>🔍</span>No transactions match your filters</div>
            : filtered.map(t => (
                <div key={t.id} className="tx-row-full">
                  <div className={`tx-avatar ${t.amount>0?'inc':'exp'}`}>{t.amount>0?'↑':'↓'}</div>
                  <div className="tx-body">
                    <div className="tx-desc">{t.description}</div>
                    <div className="tx-meta">{fmtDate(t.date)}</div>
                  </div>
                  <span className={`tx-amt ${t.amount>0?'pos':'neg'}`}>
                    {t.amount>0?'+':''}{fmt(t.amount)}
                  </span>
                  <button className="del-btn" onClick={() => setDeleteId(t.id)}>🗑</button>
                </div>
              ))}
        </div>
      </div>
    )
  }

  function ReportsPage() {
    return (
      <div className="page">
        <div className="page-hd">
          <div className="page-hd-left"><h1>Reports</h1><p>Spending breakdown & summary</p></div>
        </div>
        <div className="two-col">
          <div className="card">
            <div className="card-hd"><h3>Top Spending Categories</h3></div>
            {topCats.length === 0
              ? <div className="empty-state"><span>📂</span>No expense data yet</div>
              : topCats.map(([cat, val]) => (
                  <div key={cat} className="cat-row">
                    <span className="cat-name">{cat}</span>
                    <div className="cat-track"><div className="cat-fill" style={{ width: `${(val/maxCat)*100}%` }} /></div>
                    <span className="cat-val">{fmt(val)}</span>
                  </div>
                ))}
          </div>

          <div className="card">
            <div className="card-hd"><h3>Financial Summary</h3></div>
            <div className="summary-rows">
              {[
                { label: 'Total Income',    val: fmt(income),   cls: 'pos' },
                { label: 'Total Expenses',  val: fmt(expense),  cls: 'neg' },
                { label: 'Transactions',    val: transactions.length, cls: '' },
                { label: 'Income entries',  val: transactions.filter(t=>t.amount>0).length, cls: '' },
                { label: 'Expense entries', val: transactions.filter(t=>t.amount<0).length, cls: '' },
              ].map(r => (
                <div key={r.label} className="sum-row">
                  <span className="label">{r.label}</span>
                  <span className={`val ${r.cls}`}>{r.val}</span>
                </div>
              ))}
              <div className="sum-row total">
                <span className="label">Net Balance</span>
                <span className={`val ${balance>=0?'pos':'neg'}`}>{fmt(balance)}</span>
              </div>
              <div className="sum-row">
                <span className="label">Savings Rate</span>
                <span className="val">{savingsRate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function AnalyticsPage() {
    const incTxs = transactions.filter(t => t.amount > 0)
    const expTxs = transactions.filter(t => t.amount < 0)
    const avgInc = incTxs.length ? income / incTxs.length : 0
    const avgExp = expTxs.length ? expense / expTxs.length : 0
    const largest = [...transactions].sort((a,b)=>Math.abs(b.amount)-Math.abs(a.amount))[0]

    return (
      <div className="page">
        <div className="page-hd">
          <div className="page-hd-left"><h1>Analytics</h1><p>Detailed financial insights</p></div>
        </div>

        <div className="kpi-grid" style={{marginBottom:24}}>
          {[
            { label: 'Avg. Income',    value: fmt(avgInc), color: 'green', icon: '⚡' },
            { label: 'Avg. Expense',   value: fmt(avgExp), color: 'red',   icon: '💡' },
            { label: 'Largest Tx',     value: largest ? fmt(Math.abs(largest.amount)) : '—', color: 'blue', icon: '🔝' },
            { label: 'Total Recorded', value: transactions.length, color: 'amber', icon: '📦' },
          ].map(k => (
            <div key={k.label} className={`kpi-card ${k.color}`}>
              <div className="kpi-top">
                <span className="kpi-label">{k.label}</span>
                <div className={`kpi-icon ${k.color}`}>{k.icon}</div>
              </div>
              <div className="kpi-value">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-hd"><h3>Monthly Breakdown</h3></div>
          {months.length === 0
            ? <div className="empty-state"><span>📈</span>Add transactions to see analytics</div>
            : <table className="data-table">
                <thead>
                  <tr><th>Month</th><th>Income</th><th>Expenses</th><th>Net</th></tr>
                </thead>
                <tbody>
                  {months.map(([m, v]) => (
                    <tr key={m}>
                      <td className="bold">{m}</td>
                      <td className="pos">{fmt(v.inc)}</td>
                      <td className="neg">{fmt(v.exp)}</td>
                      <td className={v.inc-v.exp>=0?'pos':'neg'}>{fmt(v.inc-v.exp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>}
        </div>
      </div>
    )
  }

  function SettingsPage() {
    const [nameVal, setNameVal] = useState(user.name)
    const [saved, setSaved] = useState(false)

    function saveProfile(e) {
      e.preventDefault()
      if (!nameVal.trim()) return
      const users = getUsers()
      saveUsers(users.map(u => u.email === user.email ? {...u, name: nameVal.trim()} : u))
      const updated = {...user, name: nameVal.trim()}
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
      setUser(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }

    function clearAll() {
      if (!window.confirm('Delete all transactions? This cannot be undone.')) return
      setTransactions([])
      pushToast('All transactions cleared', 'info')
    }

    return (
      <div className="page">
        <div className="page-hd">
          <div className="page-hd-left"><h1>Settings</h1><p>Account & preferences</p></div>
        </div>
        <div className="settings-grid">
          <div className="card">
            <div className="card-hd"><h3>Profile Information</h3></div>
            <form onSubmit={saveProfile} className="settings-form">
              <div className="field"><label>Full Name</label><input value={nameVal} onChange={e=>setNameVal(e.target.value)} /></div>
              <div className="field"><label>Email Address</label><input value={user.email} disabled /></div>
              <button type="submit" className="btn-primary">{saved ? '✓ Saved!' : 'Save Changes'}</button>
            </form>
          </div>

          <div className="card">
            <div className="card-hd"><h3>Danger Zone</h3></div>
            <div className="info-box">⚠️ These actions are permanent and cannot be undone.</div>
            <p className="danger-note">Clearing your data will permanently remove all transactions from your account.</p>
            <button className="btn-outline-danger" onClick={clearAll}>Clear All Transactions</button>
            <button className="btn-danger" onClick={logout}>Sign Out of SpendWise</button>
          </div>
        </div>
      </div>
    )
  }

  const pages = { Dashboard: DashboardPage, Transactions: TransactionsPage, Reports: ReportsPage, Analytics: AnalyticsPage, Settings: SettingsPage }
  const PageComponent = pages[page] || DashboardPage

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sb-icon-wrap">💼</div>
          <div>
            <div className="sb-name">SpendWise</div>
            <div className="sb-tag">Finance</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Menu</div>
          {NAV.map(n => (
            <button key={n.id} className={`sb-item ${page===n.id?'active':''}`} onClick={() => { setPage(n.id); setSidebarOpen(false) }}>
              <span className="sb-icon">{n.icon}</span>
              {n.label}
            </button>
          ))}
          <div className="sidebar-divider" />
          <div className="sidebar-section-label">Account</div>
          {SETTINGS_NAV.map(n => (
            <button key={n.id} className={`sb-item ${page===n.id?'active':''}`} onClick={() => { setPage(n.id); setSidebarOpen(false) }}>
              <span className="sb-icon">{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sb-user">
            <div className="sb-avatar">{user.name[0].toUpperCase()}</div>
            <div className="sb-user-info">
              <div className="sb-user-name">{user.name}</div>
              <div className="sb-user-email">{user.email}</div>
            </div>
          </div>
          <button className="sb-logout" onClick={logout}>↪ Sign Out</button>
        </div>
      </aside>

      {sidebarOpen && <div className="overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="main-area">
        <header className="topbar">
          <button className="hamburger" onClick={() => setSidebarOpen(s => !s)}>☰</button>
          <div className="topbar-breadcrumb">
            <div className="topbar-page">{pageTitle}</div>
            <div className="topbar-sub">{pageSubtitle}</div>
          </div>
          <div className="topbar-right">
            <div className="topbar-avatar">{user.name[0].toUpperCase()}</div>
            <span className="topbar-name">{user.name.split(' ')[0]}</span>
            <button className="topbar-signout" onClick={logout}>Sign Out</button>
          </div>
        </header>

        <main className="content-area">
          <PageComponent />
        </main>
      </div>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="modal-bg" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-hd">
              <h3>Add Transaction</h3>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>✕</button>
            </div>
            <p className="modal-sub">Record a new income or expense entry.</p>

            <form onSubmit={addTx} className="auth-form">
              <div className="amount-toggle">
                <button type="button" className={`type-btn income ${addForm.type==='income'?'active':''}`} onClick={() => setAddForm(f=>({...f,type:'income'}))}>↑ Income</button>
                <button type="button" className={`type-btn expense ${addForm.type==='expense'?'active':''}`} onClick={() => setAddForm(f=>({...f,type:'expense'}))}>↓ Expense</button>
              </div>
              <div className="field">
                <label>Description</label>
                <input value={addForm.description} onChange={e=>setAddForm(f=>({...f,description:e.target.value}))} placeholder="e.g. Monthly salary, Grocery run…" autoFocus />
              </div>
              <div className="field">
                <label>Amount (INR)</label>
                <input type="number" step="0.01" min="0.01" value={addForm.amount} onChange={e=>setAddForm(f=>({...f,amount:e.target.value}))} placeholder="0.00" />
              </div>
              {addError && <div className="auth-error">{addError}</div>}
              <div className="modal-actions">
                <button type="button" className="btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add Transaction</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="modal-bg" onClick={() => setDeleteId(null)}>
          <div className="modal sm" onClick={e => e.stopPropagation()}>
            <div className="modal-confirm">
              <h3>Delete transaction?</h3>
              <p>This action is permanent and cannot be undone.</p>
              <div className="modal-actions">
                <button className="btn-outline" onClick={() => setDeleteId(null)}>Cancel</button>
                <button className="btn-danger" style={{width:'auto',marginTop:0}} onClick={() => deleteTx(deleteId)}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : 'ℹ'} {toast.msg}
        </div>
      )}
    </div>
  )
}
