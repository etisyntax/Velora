import { useEffect, useState } from 'react'
import useLock from '../lib/useLock'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Icon from '../components/Icon'

export default function SignIn() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState('in')
  const [form, setForm] = useState({ first: '', last: '', email: '', password: '', confirm: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const lock = useLock()

  // Once signed in: admins go to the dashboard, customers to their account
  useEffect(() => {
    if (auth.ready && auth.user) {
      navigate(params.get('next') || (auth.isAdmin ? '/admin' : '/account'), { replace: true })
    }
  }, [auth.ready, auth.user, auth.isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps

  const up = mode === 'up'
  const change = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (up && !strong) {
      setMsg({ ok: false, text: 'Please choose a stronger password. It needs every item on the list.' })
      setBusy(false)
      return
    }
    if (up && form.password !== form.confirm) {
      setMsg({ ok: false, text: 'The two passwords do not match.' })
      setBusy(false)
      return
    }
    if (up) {
      const { data, error } = await auth.signUp(form.email, form.password, `${form.first} ${form.last}`.trim())
      if (error) setMsg({ ok: false, text: error.message })
      else if (!data.session) setMsg({ ok: true, text: 'Check your email to confirm your account, then sign in.' })
    } else {
      const { error } = await auth.signIn(form.email, form.password)
      if (error) setMsg({ ok: false, text: 'Email or password is incorrect.' })
    }
    setBusy(false)
  }

  async function forgot() {
    if (!form.email) return setMsg({ ok: false, text: 'Enter your email above first.' })
    const { error } = await auth.resetPassword(form.email)
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'If that email has an account, a reset link is on its way.' })
  }

  const mismatch = up && form.confirm.length > 0 && form.confirm !== form.password

  // Password rules for new accounts
  const rules = [
    { label: '8 or more characters', ok: form.password.length >= 8 },
    { label: 'An uppercase letter', ok: /[A-Z]/.test(form.password) },
    { label: 'A lowercase letter', ok: /[a-z]/.test(form.password) },
    { label: 'A number', ok: /[0-9]/.test(form.password) },
    { label: 'A special character', ok: /[^A-Za-z0-9]/.test(form.password) },
  ]
  const passed = rules.filter((r) => r.ok).length
  const strong = passed === rules.length
  const strength = !form.password ? '' : passed <= 2 ? 'Weak' : passed <= 4 ? 'Almost there' : 'Strong'
  const barColour = passed <= 2 ? 'bg-danger' : passed <= 4 ? 'bg-brass' : 'bg-ok'

  const tab = (on) => `h-11 flex-1 rounded-full text-[13px] font-semibold transition-colors ${on ? 'bg-ink text-cream' : 'text-muted'}`

  return (
    <div className="flex justify-center px-4 pb-10 pt-8 md:pt-16">
      <div className="w-full max-w-[460px] rounded-[32px] bg-cream p-6 md:p-10">
        <h1 className="display text-center text-5xl leading-[0.95]">{up ? 'Join VELORA' : 'Welcome back'}</h1>
        <p className="mb-8 mt-3.5 text-center text-[15px] text-body">
          {up ? 'Create an account to save pieces and track every order.' : 'Sign in to see your orders and saved pieces.'}
        </p>
        <div className="mb-7 flex rounded-full bg-paper p-1" role="tablist">
          <button role="tab" aria-selected={!up} className={tab(!up)} onClick={() => { setMode('in'); setMsg(null) }}>Sign in</button>
          <button role="tab" aria-selected={up} className={tab(up)} onClick={() => { setMode('up'); setMsg(null) }}>Create account</button>
        </div>
        <form onSubmit={lock(submit)} className="flex flex-col gap-4">
          {up && (
            <div className="grid grid-cols-2 gap-3">
              <label className="label">First name<input className="field font-normal" required value={form.first} onChange={change('first')} autoComplete="given-name" /></label>
              <label className="label">Last name<input className="field font-normal" required value={form.last} onChange={change('last')} autoComplete="family-name" /></label>
            </div>
          )}
          <label className="label">Email address<input className="field font-normal" type="email" required value={form.email} onChange={change('email')} autoComplete="email" placeholder="you@example.com" /></label>
          <label className="label">
            Password
            <div className="relative">
              <input
                className="field pr-20 font-normal"
                type={showPw ? 'text' : 'password'}
                required
                value={form.password}
                onChange={change('password')}
                autoComplete={up ? 'new-password' : 'current-password'}
                placeholder={up ? 'Create a strong password' : 'Your password'}
                aria-describedby={up ? 'pw-rules' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                aria-pressed={showPw}
                className="absolute inset-y-0 right-1.5 my-auto h-9 rounded-full px-3.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted transition-colors hover:bg-stone hover:text-ink"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
            {up && (
              <div id="pw-rules" className="mt-3 font-normal normal-case tracking-normal" aria-live="polite">
                <div className="flex items-center gap-3">
                  <div className="flex flex-1 gap-1.5" aria-hidden="true">
                    {rules.map((r, i) => (
                      <span key={r.label} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < passed ? barColour : 'bg-line'}`} />
                    ))}
                  </div>
                  <span className={`w-24 text-right text-[12px] font-semibold ${passed <= 2 ? 'text-danger' : passed <= 4 ? 'text-muted' : 'text-ok'}`}>{strength}</span>
                </div>
                <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
                  {rules.map((r) => (
                    <li key={r.label} className={`flex items-center gap-2 transition-colors ${r.ok ? 'text-ok' : 'text-muted'}`}>
                      <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${r.ok ? 'border-ok bg-ok text-cream' : 'border-field'}`}>
                        {r.ok && <Icon name="check" size={10} />}
                      </span>
                      {r.label}
                      <span className="sr-only">{r.ok ? ', done' : ', not yet'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </label>
          {up && (
            <label className="label">
              Confirm password
              <div className="relative">
                <input
                  className={`field pr-20 font-normal ${mismatch ? 'border-danger' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  required
                  value={form.confirm}
                  onChange={change('confirm')}
                  autoComplete="new-password"
                  placeholder="Type it again"
                  aria-invalid={mismatch}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                  aria-pressed={showPw}
                  className="absolute inset-y-0 right-1.5 my-auto h-9 rounded-full px-3.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted transition-colors hover:bg-stone hover:text-ink"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              {form.confirm && (
                <span className={`mt-1.5 block text-[13px] font-normal normal-case tracking-normal ${mismatch ? 'text-danger' : 'text-ok'}`}>
                  {mismatch ? 'Passwords do not match yet' : 'Passwords match'}
                </span>
              )}
            </label>
          )}
          {!up && (
            <div className="text-right text-sm">
              <button type="button" onClick={forgot} className="underline">Forgot password?</button>
            </div>
          )}
          {msg && <p className={`text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-accent'}`} role="status">{msg.text}</p>}
          {up && (
            <p className="text-[13px] leading-relaxed text-muted">
              By creating an account you agree to our{' '}
              <Link to="/terms" className="underline underline-offset-4 hover:text-ink">terms of sale</Link> and{' '}
              <Link to="/privacy" className="underline underline-offset-4 hover:text-ink">privacy policy</Link>.
            </p>
          )}
          <button className="btn-accent mt-2 min-h-[52px]" disabled={busy}>{busy ? 'Please wait…' : up ? 'Create account' : 'Sign in'}</button>
        </form>
        <p className="mt-7 text-center text-[13px] text-muted">Signing in lets you track orders, save your wishlist and check out faster.</p>
      </div>
    </div>
  )
}
