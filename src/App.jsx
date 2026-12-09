import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import QuizFunnel from './pages/QuizFunnel'
import SalesPageV2 from './pages/SalesPageV2'
import DashboardNexaFit from './pages/DashboardNexaFit'
import TreinosCatalogo from './pages/TreinosCatalogo'
import Dieta from './pages/Dieta'
import Progresso from './pages/Progresso'
import Perfil from './pages/Perfil'
import Musica from './pages/Musica'
import Corrida from './pages/Corrida'
import Login from './pages/Login'
import DashFunnel from './pages/DashFunnel'
import { getCurrentAuthSession } from './lib/authAccess'
import { initMetaTracking, trackPageView } from './lib/metaTracking'

/* ========================================================
   NEXA FIT PRO — Roteamento Principal
   - Portal de Login (/login)
   - Funil do Quiz (/quiz)
   - App Completo Protegido (/)
   ======================================================== */

function AppRoutes() {
  const location = useLocation()

  const [hasPurchased, setHasPurchased] = useState(() => {
    const purchased = localStorage.getItem('nexafit_purchased') === 'true'
    const session = getCurrentAuthSession()
    return purchased || (session && session.subscription?.isValid)
  })

  // ─── Meta Tracking: inicializa _fbp, captura fbclid da URL ────
  useEffect(() => {
    initMetaTracking()
  }, [])

  // ─── Meta Tracking: PageView via CAPI a cada mudança de rota ──
  useEffect(() => {
    trackPageView()
  }, [location.pathname])

  const syncAuth = () => {
    const purchased = localStorage.getItem('nexafit_purchased') === 'true'
    const session = getCurrentAuthSession()
    setHasPurchased(purchased || (session && session.subscription?.isValid))
  }

  useEffect(() => {
    syncAuth()
  }, [location.pathname])

  useEffect(() => {
    window.addEventListener('storage', syncAuth)
    window.addEventListener('nexafit-auth-change', syncAuth)
    return () => {
      window.removeEventListener('storage', syncAuth)
      window.removeEventListener('nexafit-auth-change', syncAuth)
    }
  }, [])

  const handleQuizComplete = (answers) => {
    localStorage.setItem('nexafit_purchased', 'true')
    localStorage.setItem('nexafit_answers', JSON.stringify(answers))
    if (answers.name) localStorage.setItem('nexafit_name', answers.name)
    if (answers.email) localStorage.setItem('nexafit_email', answers.email)
    setHasPurchased(true)
  }

  return (
    <Routes>
      {/* 1. Portal de Login Direto do Aluno (Celular + E-mail) */}
      <Route path="/login" element={<Login onSuccess={syncAuth} />} />
      <Route path="/acesso" element={<Login onSuccess={syncAuth} />} />
      <Route path="/entrar" element={<Login onSuccess={syncAuth} />} />

      {/* 2. Funil do Quiz de Alta Conversão */}
      <Route path="/quiz" element={<QuizFunnel onComplete={handleQuizComplete} />} />

      {/* 2b. Página de Vendas V2 (Fluxo Direto: Intro -> Sexo -> Oferta) */}
      <Route path="/v2" element={<SalesPageV2 onComplete={handleQuizComplete} />} />

      {/* 3. Painel Privilegiado de Métricas, Funil Inlead & Remarketing (/dash) */}
      <Route path="/dash" element={<DashFunnel />} />

      {/* 3. Aplicação Completa Protegida */}
      <Route
        path="/"
        element={
          hasPurchased ? (
            <Layout />
          ) : (
            <QuizFunnel onComplete={handleQuizComplete} />
          )
        }
      >
        <Route index element={<DashboardNexaFit />} />
        <Route path="treinos" element={<TreinosCatalogo />} />
        <Route path="corrida" element={<Corrida />} />
        <Route path="dieta" element={<Dieta />} />
        <Route path="progresso" element={<Progresso />} />
        <Route path="musica" element={<Musica />} />
        <Route path="perfil" element={<Perfil />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
