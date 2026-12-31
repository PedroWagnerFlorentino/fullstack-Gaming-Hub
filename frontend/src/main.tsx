import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { GamesProvider } from './context/GamesContext.tsx'
import { NavigationProvider } from './context/NavigationContext.tsx'
import { ToastProvider } from './context/ToastContext.tsx'
import { ProfileProvider } from './context/ProfileContext.tsx'
import { applyTheme, savedTheme } from './theme.ts'

applyTheme(savedTheme())

createRoot(document.getElementById('root')!).render(
  <ToastProvider>
    <ProfileProvider>
      <GamesProvider>
        <NavigationProvider>
          <App />
        </NavigationProvider>
      </GamesProvider>
    </ProfileProvider>
  </ToastProvider>
)
