import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Home,
  Dumbbell,
  Calendar,
  Users,
  ClipboardList,
  Coffee,
  RefreshCw,
  Infinity as InfinityIcon,
  Check,
  X,
  Star,
  ShieldCheck,
  ChevronDown,
  Lock,
  Radio,
  Sparkles,
  ArrowLeft,
  Play,
  Pause
} from 'lucide-react'
import { STATIONS } from '../components/Layout'
import { trackInitiateCheckout, trackLead, trackViewContent, getFbp, getFbc } from '../lib/metaTracking'
import { trackQuizStep, trackQuizCheckout, getOrInitSession, captureUtms } from '../lib/quizTracker'

/* ========================================================
   NEXA FIT PRO — Página de Vendas V2 (Fluxo Direto & Simples)
   1. Apresentação (mesma IntroScreen do funil principal)
   2. Escolha de Sexo (Homem / Mulher)
   3. Página de Oferta Direta (Básico R$ 9,90 & Premium Vitalício R$ 19,90)
   ======================================================== */

// ── CONFIGURAÇÃO DOS PLANOS V2 (Cole aqui seus links da Lastlink para R$ 9,90 e R$ 19,90) ──
const V2_PLANS = [
  {
    id: 'basico_v2',
    name: 'PLANO BÁSICO',
    badgeTop: 'PLANO',
    shortTitle: 'BÁSICO',
    price: 'R$ 9,90',
    priceValue: 9.9,
    periodBadge: 'ACESSO POR 12 MESES',
    periodTopLabel: '',
    footerLabel: '★ PLANO MAIS SIMPLES ★',
    ctaLabel: 'COMPRAR O BÁSICO',
    isPremium: false,
    checkoutUrl: 'https://pagamento.trackgobr.site/checkout?p=7968341089',
    features: [
      { label: 'TREINOS EM CASA', included: true, icon: 'home' },
      { label: 'TREINOS PARA ACADEMIA', included: true, icon: 'dumbbell' },
      { label: 'ACESSO POR 12 MESES', included: true, icon: 'calendar' },
      { label: 'GRUPO VIP', included: false, icon: 'users' },
      { label: 'GUIA DE NUTRIÇÃO & DIETA IA', included: false, icon: 'nutrition' },
      { label: 'RECEITAS DETOX E DE CHÁS', included: false, icon: 'detox' },
      { label: 'ATUALIZAÇÕES E NOVOS CONTEÚDOS', included: false, icon: 'updates' },
    ]
  },
  {
    id: 'premium_v2',
    name: 'PLANO PREMIUM',
    badgeTop: '⭐ MAIS ESCOLHIDO',
    shortTitle: 'PREMIUM',
    price: 'R$ 19,90',
    pricePrefix: 'APENAS',
    priceValue: 19.9,
    periodBadge: 'VITALÍCIO',
    periodTopLabel: 'VITALÍCIO',
    footerLabel: 'PLANO MAIS COMPLETO',
    ctaLabel: 'COMPRAR O PREMIUM',
    isPremium: true,
    checkoutUrl: 'https://pagamento.trackgobr.site/checkout?p=99352160ef',
    features: [
      { label: 'TREINOS EM CASA', included: true, icon: 'home' },
      { label: 'TREINOS PARA ACADEMIA', included: true, icon: 'dumbbell' },
      { label: 'GUIA DE NUTRIÇÃO & DIETA IA', included: true, icon: 'nutrition' },
      { label: 'GRUPO VIP', included: true, icon: 'users' },
      { label: 'ACESSO VITALÍCIO', included: true, icon: 'infinity' },
      { label: 'RECEITAS DETOX E DE CHÁS', included: true, icon: 'detox' },
      { label: 'ATUALIZAÇÕES E NOVOS CONTEÚDOS', included: true, icon: 'updates' },
      { label: 'RÁDIO FITNESS 24H & CORRIDA GPS', included: true, icon: 'radio' },
    ]
  }
]

// ── Sintetizador de Som de Clique (Zero Delay) ──
function playBeepV2(frequency = 650, duration = 0.07) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(frequency, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, ctx.currentTime + duration)
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration)
  } catch (e) {}
}

function FeatureRowIcon({ type, isPremium }) {
  const color = isPremium ? '#A3E635' : '#94A3B8'
  const props = { size: 17, strokeWidth: 2, color }
  switch (type) {
    case 'home': return <Home {...props} />
    case 'dumbbell': return <Dumbbell {...props} />
    case 'calendar': return <Calendar {...props} />
    case 'users': return <Users {...props} />
    case 'nutrition': return <ClipboardList {...props} />
    case 'detox': return <Coffee {...props} />
    case 'updates': return <RefreshCw {...props} />
    case 'infinity': return <InfinityIcon {...props} />
    case 'radio': return <Radio {...props} />
    default: return <Sparkles {...props} />
  }
}

// ── 0. INTRO SCREEN (Mantida igual à apresentação principal do Nexa FIT PRO) ──
function IntroScreenV2({ onStart }) {
  return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: '10px 16px 40px' }}>
      {/* Logo Grande Centralizado */}
      <div style={{ width: '100%', display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
        <img
          src="/logo.png"
          alt="NEXA FIT PRO"
          style={{ width: '84%', maxWidth: 290, height: 'auto', display: 'block' }}
        />
      </div>

      {/* Badge de Aplicativo */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '6px 16px', borderRadius: 999,
        background: 'rgba(163,230,53,0.15)', border: '1px solid rgba(163,230,53,0.4)',
        color: 'var(--neon)', fontSize: 11.5, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.06em',
        marginBottom: 14
      }}>
        📱 APLICATIVO FITNESS COMPLETO • PROTOCOLO 2026
      </div>

      {/* Headline */}
      <h1 style={{
        fontFamily: 'var(--font-primary)',
        fontSize: 'clamp(22px, 5.8vw, 30px)',
        fontWeight: 900,
        lineHeight: 1.15,
        color: '#FFFFFF',
        marginBottom: 12,
        textTransform: 'uppercase'
      }}>
        SEU APLICATIVO DEFINITIVO DE <span style={{ color: 'var(--neon)', textShadow: '0 0 20px rgba(163,230,53,0.6)' }}>TREINO, DIETA &amp; RESULTADOS</span>
      </h1>

      {/* Subheadline */}
      <p style={{
        fontSize: 'clamp(13.5px, 3.8vw, 15px)',
        color: '#CBD5E1',
        fontWeight: 500,
        lineHeight: 1.5,
        marginBottom: 18
      }}>
        Muito mais que uma simples planilha ou dieta: tenha no seu celular o <strong style={{ color: '#fff' }}>ecossistema completo</strong> com treinos em vídeo para <strong style={{ color: 'var(--neon)' }}>casa ou academia</strong>, cardápio inteligente com IA, rastreador de corrida GPS e rádios exclusivas.
      </p>

      {/* Vídeo Hero */}
      <div style={{
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: '1.5px solid rgba(163,230,53,0.35)',
        boxShadow: '0 0 30px rgba(163,230,53,0.25)',
        marginBottom: 18,
        background: '#000',
        maxHeight: 280
      }}>
        <video
          src="/videos/quiz-result.mp4"
          autoPlay
          loop
          muted
          playsInline
          style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
        />
        <div style={{
          position: 'absolute', bottom: 8, left: 10, right: 10,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
          borderRadius: 10, padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          border: '1px solid rgba(163,230,53,0.3)'
        }}>
          <span style={{ color: 'var(--neon)', fontSize: 12 }}>⚡</span>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#fff' }}>Treine onde quiser: em casa ou na academia (15–30 min/dia)</span>
        </div>
      </div>

      {/* 6 Recursos Exclusivos */}
      <div style={{
        background: '#111215',
        borderRadius: 18,
        padding: '16px',
        marginBottom: 18,
        border: '1px solid rgba(255,255,255,0.08)',
        textAlign: 'left'
      }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--neon)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          ⚡ O QUE VOCÊ DESBLOQUEIA NO APLICATIVO:
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Treinos em Vídeo</strong> (casa ou academia)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Dieta &amp; Macros IA</strong> individualizada</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Modo Corrida &amp; GPS</strong> integrado</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Rádio Fitness 24h</strong> sem anúncios</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Controle de Água</strong> e métricas diárias</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.35 }}>
            <span style={{ color: 'var(--neon)', fontSize: 14 }}>✓</span>
            <span><strong>Comunidade VIP</strong> e suporte ativo</span>
          </div>
        </div>
      </div>

      {/* Imagem Oficial */}
      <div style={{
        borderRadius: 18,
        overflow: 'hidden',
        border: '1.5px solid rgba(163,230,53,0.35)',
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
        marginBottom: 18,
        background: '#000'
      }}>
        <img
          src="/comunidade_app_intro.jpg"
          alt="Comunidade Oficial Nexa FIT PRO"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </div>

      {/* Botão CTA Principal */}
      <button
        onClick={() => {
          playBeepV2(750, 0.08)
          onStart()
        }}
        className="quiz-cta"
        style={{
          width: '100%',
          maxWidth: 460,
          margin: '0 0 12px',
          padding: '18px 20px',
          fontSize: '16px',
          fontWeight: 900,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          boxShadow: '0 6px 25px rgba(163,230,53,0.5)',
          animation: 'pulse 2s infinite'
        }}
      >
        DESBLOQUEAR MEU ACESSO AO APP ⚡
      </button>

      <p style={{ fontSize: 12, color: '#94A3B8', margin: '0 0 14px', fontWeight: 500 }}>
        ⚡ Acesso rápido e direto em menos de 30 segundos
      </p>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <span style={{ color: '#F59E0B' }}>⭐⭐⭐⭐⭐</span>
        <span style={{ fontSize: 12.5, color: '#CBD5E1', fontWeight: 600 }}>Nota 4.9/5 • Mais de 147.000 usuários ativos</span>
      </div>
    </div>
  )
}

// ── 1. ESCOLHA DE SEXO (Vai direto para a oferta após escolher) ──
function GenderSelectScreenV2({ onSelect }) {
  return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: '16px 16px 40px' }}>
      <h2 style={{ fontSize: 'clamp(22px, 5.5vw, 26px)', fontWeight: 900, color: '#fff', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '-0.02em' }}>
        QUAL É O SEU <span style={{ color: 'var(--neon)' }}>GÊNERO BIOLÓGICO?</span>
      </h2>
      <p style={{ fontSize: 14.5, color: '#CBD5E1', fontWeight: 500, marginBottom: 28 }}>
        Para liberar o plano e os treinos ideais para o seu corpo
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Card Homem */}
        <div
          onClick={() => onSelect('male')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSelect('male')}
          style={{
            background: '#151515',
            border: '2px solid rgba(255,255,255,0.1)',
            borderRadius: 20,
            padding: '20px 12px',
            cursor: 'pointer',
            transition: 'all 0.25s ease',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--neon)'; e.currentTarget.style.transform = 'translateY(-4px)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', border: '2.5px solid var(--neon)' }}>
            <img src="/images/body-fit-man.png" alt="Homem" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ fontSize: 17, fontWeight: 900, color: '#fff' }}>👨 HOMEM</div>
          <span style={{ fontSize: 12, color: 'var(--neon)', fontWeight: 700 }}>Massa &amp; Definição</span>
        </div>

        {/* Card Mulher */}
        <div
          onClick={() => onSelect('female')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSelect('female')}
          style={{
            background: '#151515',
            border: '2px solid rgba(255,255,255,0.1)',
            borderRadius: 20,
            padding: '20px 12px',
            cursor: 'pointer',
            transition: 'all 0.25s ease',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--neon)'; e.currentTarget.style.transform = 'translateY(-4px)' }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', border: '2.5px solid var(--neon)' }}>
            <img src="/images/body-fit-woman.png" alt="Mulher" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ fontSize: 17, fontWeight: 900, color: '#fff' }}>👩 MULHER</div>
          <span style={{ fontSize: 12, color: 'var(--neon)', fontWeight: 700 }}>Secar &amp; Tonificar</span>
        </div>
      </div>
    </div>
  )
}

function decorateCheckoutUrl(urlStr) {
  if (!urlStr) return ''
  try {
    if (typeof window !== 'undefined' && typeof window.__trackgo_decorate === 'function') {
      return window.__trackgo_decorate(urlStr)
    }
    const u = new URL(urlStr, window.location.href)
    const params = new URLSearchParams(window.location.search)
    const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'sck', 'fbclid', 'gclid']
    const utms = {}

    utmKeys.forEach((k) => {
      const val = params.get(k) || localStorage.getItem(`tg_${k}`) || ''
      if (val) {
        utms[k] = val
        if (!u.searchParams.has(k)) u.searchParams.set(k, val)
      }
    })

    if (!u.searchParams.has('src') && (utms.utm_campaign || utms.utm_content)) {
      const srcParts = [utms.utm_campaign, utms.utm_content, utms.fbclid].filter(Boolean)
      if (srcParts.length) u.searchParams.set('src', srcParts.join('|'))
    }
    if (!u.searchParams.has('sck') && (utms.utm_campaign || utms.utm_content)) {
      u.searchParams.set('sck', `${utms.utm_campaign || ''}|${utms.utm_content || ''}`)
    }

    const fbp = getFbp()
    const fbc = getFbc()
    if (fbp && !u.searchParams.has('fbp')) u.searchParams.set('fbp', fbp)
    if (fbc && !u.searchParams.has('fbc')) u.searchParams.set('fbc', fbc)
    return u.toString()
  } catch (e) {
    return urlStr
  }
}

// ── BLOCO REUTILIZÁVEL DOS 2 PLANOS (BÁSICO R$ 9,90 + PREMIUM R$ 19,90) ──
function PlansBlockV2({ onBuy }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      {V2_PLANS.map((plan) => {
        const isPrem = plan.isPremium
        const href = decorateCheckoutUrl(plan.checkoutUrl)
        return (
          <div key={plan.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Barra Resumo Topo do Plano */}
            <a
              href={href || '#'}
              onClick={(e) => onBuy(plan, e)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 14,
                background: isPrem ? 'rgba(163,230,53,0.08)' : '#141414',
                border: isPrem ? '1.5px solid rgba(163,230,53,0.5)' : '1.5px solid rgba(34,197,94,0.45)',
                cursor: 'pointer',
                textDecoration: 'none'
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 900, color: '#fff', letterSpacing: '0.02em' }}>
                {plan.name}
              </span>
              <div style={{
                background: '#1C1C1C',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                padding: '6px 12px',
                textAlign: 'right'
              }}>
                {plan.periodTopLabel && (
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--neon)', letterSpacing: '0.06em', lineHeight: 1.1 }}>
                    {plan.periodTopLabel}
                  </div>
                )}
                <div style={{ fontSize: 14.5, fontWeight: 900, color: '#fff' }}>
                  {plan.price}
                </div>
              </div>
            </a>

            {/* Card Comparativo Detalhado */}
            <div style={{
              position: 'relative',
              background: isPrem
                ? 'linear-gradient(180deg, #161C11 0%, #10130E 100%)'
                : '#121316',
              borderRadius: 22,
              border: isPrem ? '2px solid var(--neon)' : '1.5px solid rgba(255,255,255,0.12)',
              boxShadow: isPrem ? '0 0 32px rgba(163,230,53,0.18)' : '0 10px 28px rgba(0,0,0,0.45)',
              padding: '24px 16px 0',
              overflow: 'visible',
              marginTop: 4
            }}>
              {/* Badge Flutuante no Topo */}
              <div style={{
                position: 'absolute',
                top: -13,
                left: '50%',
                transform: 'translateX(-50%)',
                background: isPrem ? 'var(--neon-gradient)' : '#262930',
                color: isPrem ? '#0A0A0A' : '#E2E8F0',
                border: isPrem ? 'none' : '1px solid rgba(255,255,255,0.14)',
                fontSize: 11,
                fontWeight: 900,
                padding: '4px 16px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                letterSpacing: '0.05em',
                boxShadow: isPrem ? '0 4px 14px rgba(163,230,53,0.4)' : 'none'
              }}>
                {plan.badgeTop}
              </div>

              {/* Cabeçalho do Card */}
              <div style={{ textAlign: 'center', marginBottom: 14 }}>
                {isPrem && (
                  <div style={{ fontSize: 11, fontWeight: 900, color: '#94A3B8', letterSpacing: '0.1em', marginBottom: 2 }}>
                    PLANO
                  </div>
                )}
                <div style={{
                  fontSize: 32,
                  fontWeight: 900,
                  fontStyle: 'italic',
                  letterSpacing: '-0.02em',
                  color: isPrem ? 'var(--neon)' : '#fff',
                  textShadow: isPrem ? '0 0 18px rgba(163,230,53,0.35)' : 'none',
                  lineHeight: 1.05
                }}>
                  {plan.shortTitle}
                </div>

                <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '10px auto 12px', maxWidth: 260 }} />

                {/* Preço em Destaque */}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 6 }}>
                  {plan.pricePrefix && (
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#CBD5E1', fontStyle: 'italic' }}>
                      {plan.pricePrefix}
                    </span>
                  )}
                  <span style={{
                    fontSize: 40,
                    fontWeight: 900,
                    fontStyle: 'italic',
                    color: isPrem ? 'var(--neon)' : '#FFFFFF',
                    lineHeight: 1
                  }}>
                    {plan.price}
                  </span>
                </div>

                {/* Pill de Duração */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 10,
                  padding: '5px 14px',
                  borderRadius: 10,
                  background: isPrem ? 'rgba(163,230,53,0.14)' : 'rgba(255,255,255,0.06)',
                  border: isPrem ? '1px solid rgba(163,230,53,0.35)' : '1px solid rgba(255,255,255,0.08)',
                  color: isPrem ? 'var(--neon)' : '#E2E8F0',
                  fontSize: 11.5,
                  fontWeight: 900,
                  letterSpacing: '0.04em'
                }}>
                  {isPrem ? <InfinityIcon size={15} /> : <Calendar size={14} />}
                  <span>{plan.periodBadge}</span>
                </div>
              </div>

              {/* Lista de Recursos (Checklist igual ao exemplo) */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {plan.features.map((feat, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 4px',
                      borderTop: '1px solid rgba(255,255,255,0.07)',
                      opacity: feat.included ? 1 : 0.65
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        background: isPrem ? 'rgba(163,230,53,0.1)' : 'rgba(255,255,255,0.04)',
                        border: isPrem ? '1px solid rgba(163,230,53,0.25)' : '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <FeatureRowIcon type={feat.icon} isPremium={isPrem} />
                      </div>
                      <span style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: feat.included ? '#F8FAFC' : '#94A3B8',
                        textAlign: 'left',
                        lineHeight: 1.25
                      }}>
                        {feat.label}
                      </span>
                    </div>

                    {/* Ícone Check Verde / X Vermelho */}
                    <div style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: feat.included ? '#22C55E' : '#EF4444',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {feat.included
                        ? <Check size={13} strokeWidth={3} color="#052E16" />
                        : <X size={13} strokeWidth={3} color="#FFFFFF" />
                      }
                    </div>
                  </div>
                ))}
              </div>

              {/* Faixa Inferior do Card */}
              <div style={{
                margin: '6px -16px 0',
                padding: '10px 16px',
                borderTop: '1px solid rgba(255,255,255,0.08)',
                background: isPrem ? 'rgba(163,230,53,0.08)' : 'rgba(255,255,255,0.03)',
                borderBottomLeftRadius: 20,
                borderBottomRightRadius: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: 11,
                fontWeight: 900,
                color: isPrem ? 'var(--neon)' : '#94A3B8',
                letterSpacing: '0.06em'
              }}>
                {isPrem && <ShieldCheck size={14} />}
                <span>{plan.footerLabel}</span>
              </div>
            </div>

            {/* Botão de Compra abaixo do Card (Link real para rastreio automático Track Go) */}
            <a
              href={href || '#'}
              onClick={(e) => onBuy(plan, e)}
              className={isPrem ? 'quiz-cta' : ''}
              style={isPrem ? {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                boxSizing: 'border-box',
                marginTop: 0,
                padding: '17px 20px',
                fontSize: 16,
                fontWeight: 900,
                boxShadow: '0 6px 28px rgba(163,230,53,0.45)',
                borderRadius: 14
              } : {
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                boxSizing: 'border-box',
                padding: '16px 20px',
                borderRadius: 14,
                border: 'none',
                background: '#16A34A',
                color: '#FFFFFF',
                fontFamily: 'var(--font-primary)',
                fontSize: 15.5,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                cursor: 'pointer',
                boxShadow: '0 4px 18px rgba(22,163,74,0.35)'
              }}
            >
              {plan.ctaLabel}
            </a>
          </div>
        )
      })}
    </div>
  )
}

// ── BARRA FIXA DE RÁDIOS NO TOPO DA OFERTA V2 ──
const STATION_ICONS = {
  1: '👽',
  2: '🌀',
  3: '🎧',
  4: '🔥',
  5: '🥁',
  6: '🤠',
  7: '🪕',
  8: '🎸',
  9: '🌙',
  10: '⚡'
}

function FixedRadioBarV2() {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoadingAudio, setIsLoadingAudio] = useState(false)
  const audioRef = useRef(null)

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
        audioRef.current = null
      }
    }
  }, [])

  const startStationPlayback = (idx) => {
    const station = STATIONS[idx]
    if (!station) return

    if (!audioRef.current) {
      audioRef.current = new Audio(station.url)
    } else if (audioRef.current.src !== station.url) {
      audioRef.current.pause()
      audioRef.current.src = station.url
      audioRef.current.load()
    }

    setIsLoadingAudio(true)
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true)
        setIsLoadingAudio(false)
      })
      .catch(() => {
        setIsPlaying(false)
        setIsLoadingAudio(false)
      })
  }

  const handleSelectStation = (idx) => {
    setSelectedIdx(idx)
    startStationPlayback(idx)
  }

  const handleTogglePlay = () => {
    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause()
      setIsPlaying(false)
      return
    }
    startStationPlayback(selectedIdx)
  }

  const activeStation = STATIONS[selectedIdx] || STATIONS[0]

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 120,
      background: 'linear-gradient(135deg, #15803D 0%, #16A34A 55%, #22C55E 100%)',
      borderBottom: '2px solid #A3E635',
      boxShadow: '0 8px 28px rgba(22, 163, 74, 0.45)',
      padding: '8px 12px 10px'
    }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        {/* Linha 1: Mensagem Rádio Grátis 24h + CTA Play */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 8
        }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{
              fontSize: 10,
              fontWeight: 900,
              color: '#ECFCCB',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {isLoadingAudio
                ? '⏳ SINTONIZANDO RÁDIO...'
                : isPlaying
                  ? `🔊 RÁDIO GRÁTIS 24H NO APP • NO AR`
                  : '🎧 RÁDIO GRÁTIS 24 HORAS NO APP'}
            </div>
            <div style={{
              fontSize: 13,
              fontWeight: 900,
              color: '#FFFFFF',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {isPlaying
                ? `${STATION_ICONS[activeStation.id] || '📻'} ${activeStation.name} • ${activeStation.bpm}`
                : `Escolha sua estação e aperte o play: ${STATION_ICONS[activeStation.id] || '📻'} ${activeStation.name}`}
            </div>
          </div>

          <button
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pausar rádio' : 'Tocar rádio'}
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 999,
              border: '1.5px solid #FFFFFF',
              background: isPlaying ? '#052E16' : '#A3E635',
              color: isPlaying ? '#A3E635' : '#052E16',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: 11.5,
              fontWeight: 900,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: isPlaying ? '0 0 14px rgba(5,46,22,0.5)' : '0 4px 14px rgba(0,0,0,0.28)',
              animation: !isPlaying ? 'pulse 2s infinite' : 'none'
            }}
          >
            {isPlaying ? (
              <>
                <Pause size={14} fill="#A3E635" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play size={14} fill="#052E16" />
                <span>Aperte o Play</span>
              </>
            )}
          </button>
        </div>

        {/* Linha 2: Seletor Horizontal de Estações */}
        <div style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 2
        }}>
          {STATIONS.map((station, idx) => {
            const active = selectedIdx === idx
            return (
              <button
                key={station.id}
                onClick={() => handleSelectStation(idx)}
                style={{
                  background: active ? '#A3E635' : 'rgba(5, 46, 22, 0.45)',
                  border: active ? '1.5px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: 999,
                  padding: '5px 10px',
                  color: active ? '#052E16' : '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.2s ease'
                }}
              >
                <span>{STATION_ICONS[station.id] || '📻'}</span>
                <span>{station.name}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── 2. TELA DE OFERTA DIRETA V2 ──
function OfferScreenV2({ gender, onBack, onCompleteTestAccess }) {
  const [secondsLeft, setSecondsLeft] = useState(32 * 60 + 46) // 32:46
  const [openFaq, setOpenFaq] = useState(0)
  const [pendingConfigPlan, setPendingConfigPlan] = useState(null)

  const isMale = gender === 'male'

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  const handleBuyPlan = (plan, e) => {
    playBeepV2(860, 0.09)

    try {
      localStorage.setItem('nexafit_pending_plan', plan.id)
      localStorage.setItem('nexafit_quiz_draft', JSON.stringify({ gender, funnel_version: 'v2' }))
    } catch (err) {}

    // Track Go (index.html) já dispara fbq('track', 'InitiateCheckout') e sendPing no clique em <a>.
    // Enviamos apenas o espelho server-side (CAPI) com valor e IDs para evitar duplicidade no browser.
    trackInitiateCheckout(
      plan.priceValue,
      'BRL',
      {},
      {
        content_name: `${plan.name} V2`,
        content_ids: [plan.id],
        content_type: 'product',
        num_items: 1
      },
      { skipPixel: true }
    )

    try {
      trackQuizCheckout({ id: plan.id, title: plan.name, price: plan.price }, { gender, funnel_version: 'v2' })
    } catch (err) {}

    if (!plan.checkoutUrl || !plan.checkoutUrl.startsWith('http')) {
      if (e) e.preventDefault()
      setPendingConfigPlan(plan)
    }
  }

  const faqs = [
    {
      q: 'Qual a diferença entre o plano de R$9,90 e o PREMIUM de R$19,90?',
      a: 'O plano de R$9,90 oferece acesso aos treinos por 12 meses. Já o plano PREMIUM (R$19,90) inclui acesso vitalício, além de conteúdos extras como guia de nutrição, receitas detox, entrada no grupo VIP, Rádio Fitness 24h e todas as atualizações futuras.'
    },
    {
      q: 'O pagamento é recorrente?',
      a: 'Não! O pagamento é único, sem mensalidades e sem cobranças automáticas. Você paga apenas uma vez (R$ 9,90 no Básico ou R$ 19,90 no Premium Vitalício).'
    },
    {
      q: 'Os bônus valem pra qualquer plano?',
      a: 'Sim! Garantindo o seu acesso hoje dentro da oferta especial, os 2 bônus exclusivos (Mobilidade e Alongamento + Core Definido) ficam disponíveis para você no aplicativo.'
    },
    {
      q: 'Preciso de academia para seguir os treinos?',
      a: 'Não! Todos os treinos do NEXA FIT PRO possuem versão completa para fazer em casa sem equipamentos e também opção para academia com aparelhos.'
    },
    {
      q: 'E se eu não me adaptar ao programa?',
      a: 'Você tem Garantia Incondicional de 7 Dias. Se não curtir os treinos, o suporte ou os resultados, basta solicitar o reembolso e devolvemos 100% do seu dinheiro, sem perguntas.'
    },
    {
      q: 'Em quanto tempo verei resultados?',
      a: 'Nos primeiros 7 a 14 dias você já percebe menos inchaço, mais disposição e melhora postural. Seguindo os treinos e orientações com constância, a evolução física aparece semana após semana.'
    }
  ]

  const reviews = [
    {
      name: 'Arlete Ribeiro',
      avatar: '/images/LORENA.png',
      text: 'Já paguei mais de R$100 por mês em consultoria... e aqui tive acesso vitalício por R$19,90. Sério, não tem comparação.'
    },
    {
      name: 'Maria Ferreira',
      avatar: '/images/sandra.png',
      text: 'Não acreditei quando vi o valor. Paguei menos que um lanche e ganhei treino, dieta e até receita detox. Vale cada centavo!'
    }
  ]

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '108px 16px 48px', color: '#fff', fontFamily: 'var(--font-primary)' }}>
      {/* Barra Fixa de Rádios no Topo */}
      <FixedRadioBarV2 />

      {/* Barra Superior Discreta */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button
          onClick={onBack}
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: '#CBD5E1',
            borderRadius: 10,
            padding: '6px 12px',
            fontSize: 12,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer'
          }}
        >
          <ArrowLeft size={14} />
          <span>Voltar</span>
        </button>

        <img src="/logo.png" alt="NEXA FIT PRO" style={{ height: 30, objectFit: 'contain' }} />

        <div style={{
          fontSize: 10.5,
          fontWeight: 900,
          color: 'var(--neon)',
          background: 'rgba(163,230,53,0.12)',
          border: '1px solid rgba(163,230,53,0.3)',
          padding: '4px 9px',
          borderRadius: 999
        }}>
          {isMale ? '👨 MASCULINO' : '👩 FEMININO'}
        </div>
      </div>

      {/* ── 1. HERO DIRETO DA OFERTA ── */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{
          borderRadius: 20,
          overflow: 'hidden',
          border: '1.5px solid rgba(163,230,53,0.35)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
          marginBottom: 14,
          background: '#000'
        }}>
          <img
            src="/comunidade_nexafit.jpg"
            alt="Comunidade Nexa FIT PRO"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <p style={{ fontSize: 13.5, color: '#CBD5E1', lineHeight: 1.5, marginBottom: 14, fontWeight: 500 }}>
          Junte-se a milhares de {isMale ? 'alunos' : 'alunas'} que já transformaram o corpo com treinos simples, diretos e feitos sob medida — tudo por um valor simbólico.
        </p>

        <h1 style={{ fontSize: 'clamp(20px, 5.4vw, 24px)', fontWeight: 900, color: '#fff', lineHeight: 1.2 }}>
          Escolha o plano e dê início à sua evolução.
        </h1>
      </div>

      {/* ── 2. CARDS DOS PLANOS (R$ 9,90 E R$ 19,90) ── */}
      <div style={{ marginBottom: 32 }}>
        <PlansBlockV2 onBuy={handleBuyPlan} />
      </div>

      {/* ── 3. PROVA SOCIAL / AVALIAÇÕES ── */}
      <div style={{ marginBottom: 30 }}>
        <h2 style={{ fontSize: 16.5, fontWeight: 900, color: '#fff', textAlign: 'center', lineHeight: 1.35, marginBottom: 16 }}>
          Aprovado por milhares de alunos. Nota <span style={{ color: 'var(--neon)' }}>4.8 ⭐</span> com mais de 10.000 avaliações.
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {reviews.map((rev, idx) => (
            <div
              key={idx}
              style={{
                background: '#141414',
                border: '1px solid rgba(255,255,255,0.09)',
                borderRadius: 16,
                padding: 14,
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start'
              }}
            >
              <img
                src={rev.avatar}
                alt={rev.name}
                style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--neon)', flexShrink: 0 }}
              />
              <div>
                <div style={{ display: 'flex', gap: 2, marginBottom: 3 }}>
                  {[...Array(5)].map((_, sIdx) => (
                    <Star key={sIdx} size={13} fill="#FACC15" color="#FACC15" />
                  ))}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 900, color: '#fff', marginBottom: 4 }}>{rev.name}</div>
                <p style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.45, margin: 0 }}>{rev.text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Card Antes & Depois */}
        <div style={{
          background: '#141414',
          border: '1px solid rgba(163,230,53,0.28)',
          borderRadius: 18,
          overflow: 'hidden',
          boxShadow: '0 8px 26px rgba(0,0,0,0.45)'
        }}>
          <div style={{ position: 'relative', background: '#000' }}>
            <img
              src={isMale ? '/images/male-transformation.jpg' : '/images/jennifer-transformation.jpg'}
              alt={isMale ? 'Transformação Marcelo' : 'Transformação Ana Cleide'}
              style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 340, objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute',
              bottom: 10,
              right: 10,
              background: 'rgba(10,10,10,0.82)',
              border: '1px solid rgba(163,230,53,0.5)',
              borderRadius: 8,
              padding: '4px 9px',
              fontSize: 10,
              fontWeight: 900,
              color: 'var(--neon)',
              letterSpacing: '0.05em'
            }}>
              NEXA FIT PRO
            </div>
          </div>
          <div style={{ padding: '14px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#fff', marginBottom: 4 }}>
              {isMale ? 'Marcelo secou a barriga!' : 'Ana Cleide secou a barriga!'}
            </div>
            <p style={{ fontSize: 12.5, color: '#94A3B8', margin: 0, lineHeight: 1.45 }}>
              &ldquo;Achei que ia ser mais um aplicativo furado, mas o treino e a dieta juntos deram resultado mesmo.&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* ── 4. 2 BÔNUS EXCLUSIVOS SÓ HOJE ── */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 17, fontWeight: 900, color: '#fff', textAlign: 'center', lineHeight: 1.4, marginBottom: 14 }}>
          Além de tudo, você ainda garante<br />
          2 🎁 BÔNUS EXCLUSIVOS{' '}
          <span style={{
            background: '#DC2626',
            color: '#fff',
            padding: '2px 8px',
            borderRadius: 6,
            fontSize: 15,
            display: 'inline-block'
          }}>
            só hoje!
          </span>
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {/* Bônus 1: Mobilidade e Alongamento */}
          <div style={{
            background: '#141414',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ position: 'relative', height: 205, background: '#090B0E', overflow: 'hidden' }}>
              <img
                src={isMale ? '/images/healthy-man.jpg' : '/images/woman-ab-tone.jpg'}
                alt="Mobilidade e Alongamento"
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(10,10,10,0.82) 0%, rgba(10,10,10,0.28) 55%, rgba(10,10,10,0.92) 100%)',
                padding: '12px 10px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'center'
              }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--neon)', letterSpacing: '0.06em' }}>
                    🎁 BÔNUS EXCLUSIVO
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#fff', lineHeight: 1.1, marginTop: 4, textTransform: 'uppercase' }}>
                    MOBILIDADE<br />E ALONGAMENTO
                  </div>
                </div>
                <div style={{
                  background: 'rgba(163,230,53,0.92)',
                  color: '#0A0A0A',
                  fontSize: 9.5,
                  fontWeight: 900,
                  padding: '4px 6px',
                  borderRadius: 8
                }}>
                  INCLUSO NO SEU ACESSO
                </div>
              </div>
            </div>
            <div style={{ padding: '12px 10px', textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
                🎁 Mobilidade e Alongamento
              </div>
              <p style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.4, margin: 0 }}>
                Sequência rápida pra soltar o corpo, melhorar a postura e evitar dores.
              </p>
            </div>
          </div>

          {/* Bônus 2: Core Definido */}
          <div style={{
            background: '#141414',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ position: 'relative', height: 205, background: '#090B0E', overflow: 'hidden' }}>
              <img
                src={isMale ? '/images/transform-male.jpg' : '/images/woman-muscular.jpg'}
                alt="Core Definido"
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.62 }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(10,10,10,0.82) 0%, rgba(10,10,10,0.28) 55%, rgba(10,10,10,0.92) 100%)',
                padding: '12px 10px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'center'
              }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--neon)', letterSpacing: '0.06em' }}>
                    🎁 BÔNUS EXCLUSIVO!
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#fff', lineHeight: 1.1, marginTop: 4, textTransform: 'uppercase' }}>
                    CORE DEFINIDO<br />EM CASA
                  </div>
                </div>
                <div style={{
                  background: 'rgba(163,230,53,0.92)',
                  color: '#0A0A0A',
                  fontSize: 9.5,
                  fontWeight: 900,
                  padding: '4px 6px',
                  borderRadius: 8
                }}>
                  INCLUSO • NEXA FIT PRO
                </div>
              </div>
            </div>
            <div style={{ padding: '12px 10px', textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
                🎁 Core Definido
              </div>
              <p style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.4, margin: 0 }}>
                Abdômen isolado pra fortalecer e trincar o core em poucos minutos, de qualquer lugar.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. CRONÔMETRO DE URGÊNCIA ── */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 8, marginBottom: 28 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {mins.split('').map((digit, i) => (
              <div key={i} style={{
                width: 38,
                height: 44,
                borderRadius: 10,
                background: 'rgba(239,68,68,0.14)',
                border: '1px solid rgba(239,68,68,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                fontWeight: 900,
                color: '#F87171'
              }}>
                {digit}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, fontWeight: 700 }}>min</div>
        </div>

        <div style={{ fontSize: 24, fontWeight: 900, color: '#F87171', lineHeight: '42px' }}>:</div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {secs.split('').map((digit, i) => (
              <div key={i} style={{
                width: 38,
                height: 44,
                borderRadius: 10,
                background: 'rgba(239,68,68,0.14)',
                border: '1px solid rgba(239,68,68,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                fontWeight: 900,
                color: '#F87171'
              }}>
                {digit}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, fontWeight: 700 }}>seg</div>
        </div>
      </div>

      {/* ── 6. GARANTIA INCONDICIONAL DE 7 DIAS ── */}
      <div style={{
        background: '#141414',
        border: '1.5px solid rgba(163,230,53,0.3)',
        borderRadius: 22,
        padding: '24px 18px',
        textAlign: 'center',
        marginBottom: 30
      }}>
        {/* Selo Circular 7 Dias */}
        <div style={{
          width: 148,
          height: 148,
          margin: '0 auto 16px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #18230F 0%, #0E130B 68%, #223812 100%)',
          border: '6px solid var(--neon)',
          boxShadow: '0 0 28px rgba(163,230,53,0.28)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: '#fff', letterSpacing: '0.18em' }}>GARANTIA</div>
          <div style={{ display: 'flex', gap: 3, margin: '3px 0' }}>
            <Star size={11} fill="#FACC15" color="#FACC15" />
            <Star size={13} fill="#FACC15" color="#FACC15" />
            <Star size={11} fill="#FACC15" color="#FACC15" />
          </div>
          <div style={{ fontSize: 44, fontWeight: 900, color: '#FACC15', lineHeight: 0.9 }}>7</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#FACC15', letterSpacing: '0.1em' }}>DIAS</div>
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#CBD5E1', letterSpacing: '0.14em', marginTop: 3 }}>SETE DIAS</div>
        </div>

        <h3 style={{ fontSize: 19, fontWeight: 900, color: '#fff', marginBottom: 8 }}>
          Garantia Incondicional de 7 Dias
        </h3>
        <p style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.5, margin: 0 }}>
          Teste o <strong style={{ color: 'var(--neon)' }}>NEXA FIT PRO</strong> por 7 dias sem risco.<br />
          Se não curtir os treinos, o suporte ou os resultados, devolvemos 100% do seu dinheiro. Sem perguntas, sem burocracia.
        </p>
      </div>

      {/* ── 7. REPETIÇÃO DOS PLANOS (CHECKOUT DIRETO) ── */}
      <div style={{ marginBottom: 32 }}>
        <PlansBlockV2 onBuy={handleBuyPlan} />
      </div>

      {/* ── 8. PERGUNTAS FREQUENTES (FAQ) ── */}
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900, color: '#fff', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>❓</span>
          <span>Perguntas Frequentes</span>
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                style={{
                  background: '#141414',
                  border: isOpen ? '1px solid rgba(163,230,53,0.4)' : '1px solid rgba(255,255,255,0.09)',
                  borderRadius: 14,
                  overflow: 'hidden'
                }}
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: 13.5,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    cursor: 'pointer'
                  }}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    color={isOpen ? '#A3E635' : '#94A3B8'}
                    style={{ flexShrink: 0, transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  />
                </button>
                {isOpen && (
                  <div style={{
                    padding: '0 16px 14px',
                    fontSize: 12.5,
                    color: '#CBD5E1',
                    lineHeight: 1.55,
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    paddingTop: 10
                  }}>
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── 9. RODAPÉ NEXA FIT PRO ── */}
      <footer style={{ textAlign: 'center', paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <img src="/logo.png" alt="NEXA FIT PRO" style={{ height: 28, opacity: 0.7, marginBottom: 10, objectFit: 'contain' }} />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, fontSize: 11, color: '#94A3B8', marginBottom: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Lock size={12} color="#A3E635" /> Pagamento Seguro</span>
          <span>•</span>
          <span>PIX ou Cartão</span>
          <span>•</span>
          <span>Garantia 7 Dias</span>
        </div>
        <p style={{ fontSize: 11, color: '#64748B', margin: 0 }}>
          © 2026 NEXA FIT PRO • Todos os direitos reservados
        </p>
      </footer>

      {/* ── MODAL DE AVISO CASO LINK DE CHECKOUT AINDA NÃO TENHA SIDO INSERIDO ── */}
      {pendingConfigPlan && (
        <div
          onClick={() => setPendingConfigPlan(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 380,
              background: '#141414',
              border: '1.5px solid var(--neon)',
              borderRadius: 20,
              padding: 20,
              textAlign: 'center',
              boxShadow: '0 20px 50px rgba(0,0,0,0.8)'
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--neon)', textTransform: 'uppercase', marginBottom: 6 }}>
              Modo Teste • {pendingConfigPlan.name} ({pendingConfigPlan.price})
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: '#fff', marginBottom: 8 }}>
              Link de checkout pendente
            </h3>
            <p style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.5, marginBottom: 16 }}>
              Os eventos do Meta Pixel e Funil V2 foram disparados! Para redirecionar ao pagamento real, cole a URL da Lastlink em <code style={{ color: 'var(--neon)' }}>V2_PLANS</code> dentro de <code style={{ color: 'var(--neon)' }}>SalesPageV2.jsx</code>.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                onClick={() => {
                  setPendingConfigPlan(null)
                  if (onCompleteTestAccess) onCompleteTestAccess({ gender, plan: pendingConfigPlan.id, funnel_version: 'v2' })
                }}
                className="quiz-cta"
                style={{ marginTop: 0, padding: '12px 16px', fontSize: 13 }}
              >
                SIMULAR ENTRADA NO APP (TESTE) ⚡
              </button>
              <button
                onClick={() => setPendingConfigPlan(null)}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  color: '#CBD5E1',
                  borderRadius: 12,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── COMPONENTE PRINCIPAL DO FUNIL V2 (3 ETAPAS) ──
export default function SalesPageV2({ onComplete }) {
  const navigate = useNavigate()
  const [step, setStep] = useState('intro') // 'intro' | 'gender' | 'offer'
  const [gender, setGender] = useState('female')

  useEffect(() => {
    captureUtms()
    getOrInitSession()
    const stepIndex = step === 'intro' ? 0 : step === 'gender' ? 1 : 2
    const screenType = step === 'offer' ? 'checkout' : step
    trackQuizStep(
      { id: `v2_${step}`, type: screenType },
      stepIndex,
      3,
      { gender: step === 'intro' ? null : gender, funnel_version: 'v2' }
    )

    if (step === 'offer') {
      trackViewContent('Sales Page V2 Offer', 'Funnel V2', undefined, 'BRL', {})
      trackLead({}, { content_name: 'Nexa FIT PRO - V2 Offer', content_category: 'Fitness Plan' })
    }
  }, [step, gender])

  const handleGenderSelect = (selectedGender) => {
    playBeepV2(680, 0.08)
    setGender(selectedGender)
    setTimeout(() => {
      setStep('offer')
      window.scrollTo(0, 0)
    }, 220)
  }

  return (
    <div className="quiz-container" style={{ position: 'relative', minHeight: '100vh', background: '#0A0A0A' }}>
      {/* Top Bar na escolha de gênero */}
      {step === 'gender' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: 'rgba(10,10,10,0.94)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          padding: '8px 16px 10px'
        }}>
          <div style={{ maxWidth: 480, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 36 }}>
            <button
              onClick={() => setStep('intro')}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                padding: '5px 12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span>←</span>
              <span>Voltar</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <img src="/favicon.svg" alt="Nexa FIT PRO" style={{ height: 20, width: 20 }} />
              <span style={{ fontSize: 13, fontWeight: 900, letterSpacing: '0.04em', color: '#fff' }}>
                NEXA <span style={{ color: 'var(--neon)' }}>FIT PRO</span>
              </span>
            </div>

            <div style={{ width: 60 }} />
          </div>
          <div style={{ maxWidth: 480, margin: '6px auto 0', height: 4, background: '#1c1c1c', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: '50%', height: '100%', background: 'var(--neon-gradient)', borderRadius: 2 }} />
          </div>
        </div>
      )}

      <div
        className={step === 'offer' ? 'quiz-checkout-content' : 'quiz-content'}
        style={{
          animation: 'fadeIn 0.2s ease',
          paddingTop: step === 'gender' ? 76 : 12,
          paddingBottom: step === 'offer' ? 20 : 60
        }}
      >
        {step === 'intro' && (
          <IntroScreenV2
            onStart={() => {
              setStep('gender')
              window.scrollTo(0, 0)
            }}
          />
        )}
        {step === 'gender' && (
          <GenderSelectScreenV2 onSelect={handleGenderSelect} />
        )}
        {step === 'offer' && (
          <OfferScreenV2
            gender={gender}
            onBack={() => {
              setStep('gender')
              window.scrollTo(0, 0)
            }}
            onCompleteTestAccess={(data) => {
              if (onComplete) onComplete(data)
              navigate('/')
            }}
          />
        )}
      </div>
    </div>
  )
}
