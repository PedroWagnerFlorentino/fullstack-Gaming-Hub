import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { GamesProvider } from './context/GamesContext.tsx'
import { ToastProvider } from './context/ToastContext.tsx'
import { ProfileProvider } from './context/ProfileContext.tsx'
import { restoreAccent } from './components/ui/avatarColors.ts'

restoreAccent()

createRoot(document.getElementById('root')!).render(
  <ToastProvider>
    <ProfileProvider>
      <GamesProvider>
        <App />
      </GamesProvider>
    </ProfileProvider>
  </ToastProvider>
)
