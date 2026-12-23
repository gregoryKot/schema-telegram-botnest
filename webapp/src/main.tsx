import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/index-tail.css' // хвост index.css: разделы экранов, вынесенные из него, — сразу за ним
import '../../shared/src/theme/utilities.css' // утилиты — строго ПОСЛЕ index.css и хвоста (почему — в самом файле)
// Примитивы paper/* — в главном чанке после cabinet.css: из компонентов файл уезжал перед index.css и проигрывал (g4).
import './styles/paper-app.css'
import App from './App.tsx'
import { enablePressFeedback } from './utils/pressFeedback'
import { installChunkReloadListener } from './utils/chunkReload'

enablePressFeedback() // iOS: без touchstart не горит :active
installChunkReloadListener()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
