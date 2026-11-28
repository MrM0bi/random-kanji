import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { loadConfig } from './lib/config'
import { initTheme } from './lib/theme'

// Apply the persisted theme before anything renders (index.html already set
// the class pre-paint; this keeps it in sync with the store from here on).
initTheme()

// Start the config fetch now and mount immediately: App awaits this same
// promise in parallel with the deck download instead of after it.
loadConfig()
mount(App, {
  target: document.getElementById('app')!,
})
