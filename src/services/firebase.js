import { initializeApp } from 'firebase/app'

// Geliştirmede test projesi (.env.development), yayında canlı proje (.env.production).
const env = import.meta.env
export const config = {
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  apiKey: env.VITE_FIREBASE_API_KEY || undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID || undefined,
  appId: env.VITE_FIREBASE_APP_ID || undefined,
}
export const app = initializeApp(config)
export const root = env.VITE_FIREBASE_ROOT || 'irfaniye_v2'
export const hasAuth = Boolean(config.apiKey)
