import './globals.css';

export const metadata = {
  title: 'Storytime Shorts Creator',
  description: 'App for creating YouTube Shorts',
}

export default function RootLayout({ children }) {
  return (
    <html lang="mr">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;700&family=Outfit:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <nav className="navbar">
            <a href="/" className="nav-link">🎙️ Record Voiceover</a>
            <a href="/render" className="nav-link">✨ Clean & Enhance</a>
        </nav>
        <div className="main-content">
            {children}
        </div>
      </body>
    </html>
  )
}
