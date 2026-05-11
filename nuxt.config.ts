export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      '@tailwindcss/postcss': {}
    }
  },
  nitro: {
    compressPublicAssets: true,
    serveStatic: 'inline'
  },
  app: {
    head: {
      title: 'Gambettes - Activite physique',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Suivi d\'activite physique : eau, pas, exercices' }
      ]
    }
  }
})
