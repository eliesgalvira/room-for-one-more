import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from '@/components/Shell.tsx'
import { LocaleProvider } from '@/lib/locale.tsx'
import { AccessPage } from '@/pages/AccessPage.tsx'
import { AirtimePage } from '@/pages/AirtimePage.tsx'
import { ContentionPage } from '@/pages/ContentionPage.tsx'
import { DrillPage } from '@/pages/DrillPage.tsx'
import { DrillsPage } from '@/pages/DrillsPage.tsx'
import { EthernetPage } from '@/pages/EthernetPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { IpPage } from '@/pages/IpPage.tsx'
import { MockPage } from '@/pages/MockPage.tsx'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'
import { PolicingPage } from '@/pages/PolicingPage.tsx'
import { ReferencePage } from '@/pages/ReferencePage.tsx'
import { RingsPage } from '@/pages/RingsPage.tsx'
import { SdhPage } from '@/pages/SdhPage.tsx'
import { TransportPage } from '@/pages/TransportPage.tsx'

function ScrollOnNavigate() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash === '') {
      window.scrollTo(0, 0)
    } else {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    }
  }, [pathname, hash])
  return null
}

export function AppRoutes() {
  return (
    <LocaleProvider>
      <ScrollOnNavigate />
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/policing" element={<PolicingPage />} />
          <Route path="/access" element={<AccessPage />} />
          <Route path="/airtime" element={<AirtimePage />} />
          <Route path="/rings" element={<RingsPage />} />
          <Route path="/sdh" element={<SdhPage />} />
          <Route path="/contention" element={<ContentionPage />} />
          <Route path="/ethernet" element={<EthernetPage />} />
          <Route path="/ip" element={<IpPage />} />
          <Route path="/transport" element={<TransportPage />} />
          <Route path="/drills" element={<DrillsPage />} />
          <Route path="/drills/:id" element={<DrillPage />} />
          <Route path="/mock" element={<MockPage />} />
          <Route path="/reference" element={<ReferencePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </LocaleProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
