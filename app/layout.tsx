import './globals.css'
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en-GB"><head>
  <title>Tempo · Life Planner</title>
  <meta name="description" content="A personal planner for habits, workouts, school, events, plans and notes."/>
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
  <meta name="theme-color" content="#0c0d0f"/>
  <meta name="apple-mobile-web-app-capable" content="yes"/>
  <meta name="apple-mobile-web-app-title" content="Tempo"/>
  <link rel="icon" href="/favicon.svg"/><link rel="apple-touch-icon" href="/tempo-180.png"/>
  <link rel="manifest" href="/manifest.webmanifest"/>
  <link rel="preload" as="font" type="font/woff2" href="/geist.woff2" crossOrigin="anonymous"/>
 </head><body>{children}</body></html>
}
