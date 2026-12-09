import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Smartphone, Mail, Lock, Zap, CheckCircle2 } from 'lucide-react'
import { directLoginWithPhoneAndEmail } from '../lib/authAccess'
import { trackCompleteRegistration } from '../lib/metaTracking'

/* ========================================================
   NEXA FIT PRO — Login Direto (Celular + E-mail)
   Acesso imediato ao aplicativo apenas com celular e e-mail
   ======================================================== */

function formatPhoneBR(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export default function Login({ onSuccess }) {
  const [phone, setPhone] = useState(() => {
    const saved = localStorage.getItem('nexafit_phone') || ''
    return saved ? formatPhoneBR(saved) : ''
  })
  const [email, setEmail] = useState(() => localStorage.getItem('nexafit_email') || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successInfo, setSuccessInfo] = useState(null)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessInfo(null)
    setLoading(true)

    try {
      const result = await directLoginWithPhoneAndEmail({ phone, email })

      if (result.success) {
        setSuccessInfo(result.subscription)

        try {
          trackCompleteRegistration(
            {
              email: result.user.email,
              phone: result.user.phone
            },
            {
              content_name: result.subscription?.planName || 'Nexa FIT PRO',
              status: 'complete',
              currency: 'BRL'
            }
          )
        } catch (err) {}

        if (onSuccess) onSuccess(result)

        setTimeout(() => {
          navigate('/', { replace: true })
        }, 650)
      } else {
        setError(result.error || 'Confira seu celular e e-mail para entrar.')
      }
    } catch (err) {
      console.error(err)
      setError('Erro ao liberar acesso. Tente novamente em instantes.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #141f0b 0%, #0a0a0a 58%, #050505 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      color: '#fff',
      fontFamily: 'var(--font-primary)'
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logotipo & Cabeçalho */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img
            src="/logo.png"
            alt="NEXA FIT PRO"
            style={{ height: 48, margin: '0 auto 14px', display: 'block', objectFit: 'contain' }}
          />
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 14px',
            borderRadius: 999,
            background: 'rgba(163,230,53,0.14)',
            border: '1px solid rgba(163,230,53,0.38)',
            color: 'var(--neon)',
            fontSize: 11,
            fontWeight: 900,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: 12
          }}>
            <Zap size={13} fill="#A3E635" />
            <span>Acesso Direto ao App</span>
          </div>

          <h1 style={{ fontSize: 24, fontWeight: 900, letterSpacing: -0.5, margin: '0 0 6px' }}>
            Entre no seu Aplicativo
          </h1>
          <p style={{ fontSize: 13.5, color: '#94A3B8', margin: 0, lineHeight: 1.45 }}>
            Coloque seu celular e seu e-mail para acessar todos os treinos, dietas e rádios agora mesmo.
          </p>
        </div>

        {/* Card Principal */}
        <div style={{
          background: '#121316',
          border: '1.5px solid rgba(163,230,53,0.35)',
          borderRadius: 24,
          padding: '24px 20px',
          boxShadow: '0 14px 45px rgba(0,0,0,0.8), 0 0 24px rgba(163,230,53,0.1)'
        }}>
          {/* Sucesso */}
          {successInfo && (
            <div style={{
              background: 'rgba(34,197,94,0.14)',
              border: '1.5px solid #22C55E',
              borderRadius: 16,
              padding: '14px 16px',
              marginBottom: 18,
              textAlign: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#4ADE80', fontWeight: 900, fontSize: 14 }}>
                <CheckCircle2 size={18} />
                <span>ACESSO LIBERADO!</span>
              </div>
              <div style={{ fontSize: 12, color: '#E2E8F0', marginTop: 4 }}>
                Entrando direto no Nexa FIT PRO...
              </div>
            </div>
          )}

          {/* Erro */}
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.12)',
              border: '1.5px solid #EF4444',
              borderRadius: 14,
              padding: '12px 14px',
              marginBottom: 18,
              color: '#FCA5A5',
              fontSize: 13,
              fontWeight: 700,
              lineHeight: 1.4
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Formulário Celular + E-mail */}
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Campo Celular */}
            <div>
              <label style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 900,
                color: 'var(--neon)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 7
              }}>
                Seu Celular (WhatsApp)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                  placeholder="(11) 99999-9999"
                  required
                  style={{
                    width: '100%',
                    height: 52,
                    background: '#1A1B1F',
                    border: '1.5px solid rgba(255,255,255,0.12)',
                    borderRadius: 14,
                    padding: '0 16px 0 44px',
                    color: '#fff',
                    fontSize: 15.5,
                    fontWeight: 600,
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s ease'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = 'var(--neon)' }}
                  onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.12)' }}
                />
                <Smartphone
                  size={18}
                  color="#A3E635"
                  style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', opacity: 0.85 }}
                />
              </div>
            </div>

            {/* Campo E-mail */}
            <div>
              <label style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 900,
                color: 'var(--neon)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 7
              }}>
                Seu E-mail
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@gmail.com"
                  required
                  style={{
                    width: '100%',
                    height: 52,
                    background: '#1A1B1F',
                    border: '1.5px solid rgba(255,255,255,0.12)',
                    borderRadius: 14,
                    padding: '0 16px 0 44px',
                    color: '#fff',
                    fontSize: 15.5,
                    fontWeight: 600,
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s ease'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = 'var(--neon)' }}
                  onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.12)' }}
                />
                <Mail
                  size={18}
                  color="#A3E635"
                  style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', opacity: 0.85 }}
                />
              </div>
            </div>

            {/* Botão de Acesso Direto */}
            <button
              type="submit"
              disabled={loading || !!successInfo}
              className="quiz-cta"
              style={{
                marginTop: 4,
                height: 54,
                padding: '0 20px',
                borderRadius: 14,
                fontSize: 15.5,
                fontWeight: 900,
                boxShadow: '0 6px 24px rgba(163,230,53,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              {loading ? 'LIBERANDO ACESSO...' : successInfo ? 'ACESSO LIBERADO ✓' : 'ENTRAR NO APLICATIVO ⚡'}
            </button>
          </form>

          {/* Selos de Confiança */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-around',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            marginTop: 20,
            paddingTop: 14,
            fontSize: 11,
            color: '#94A3B8'
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Lock size={12} color="#A3E635" /> Acesso Imediato
            </span>
            <span>⚡ Treinos, Dieta &amp; Rádio 24h</span>
          </div>
        </div>

        {/* Link Secundário para Página de Planos */}
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <p style={{ fontSize: 13, color: '#94A3B8', margin: 0 }}>
            Quer conhecer os planos?{' '}
            <Link to="/v2" style={{ color: 'var(--neon)', fontWeight: 800, textDecoration: 'none' }}>
              Ver Oferta Especial
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
