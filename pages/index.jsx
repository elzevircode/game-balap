import Head from 'next/head'
import { useEffect } from 'react'

export default function Race() {
  useEffect(() => {
    // Only mount the WebGL engine after React has hydrated the page.
    if (document.getElementById('engine')) return
    const engine = document.createElement('script')
    engine.id = 'engine'
    engine.src = './app.js'
    document.body.appendChild(engine)
  }, [])
  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"
        />
        <meta name="theme-color" content="#090c11" />
        <title>Apex Rush — Supercar Racing</title>
        <link rel="icon" href="./icon.png" />
        <link rel="manifest" href="./app.webmanifest" />
        <link rel="stylesheet" href="./style.css" />
        <link rel="preload" href="./art/apex.webp" as="image" />
      </Head>
      <div id="scenery"></div>
      <header>
        <div className="brand">
          <svg viewBox="0 0 76 48">
            <path
              fill="currentColor"
              d="M0 44 36 4h22L23 44H10L40 10 4 44zm31 0L60 10l12 34H58l-5-15-12 15z"
            />
          </svg>
          APEX<span>RUSH</span>
        </div>
        <div id="head"></div>
      </header>
      <main id="view"></main>
      <section id="stage"></section>
      <section id="hud"></section>
      <div id="notice" role="status"></div>
      <div id="splash" hidden={true}>
        <div className="brand">
          APEX<span>RUSH</span>
        </div>
        <div>
          DEVELOPED BY <b>PETER</b>
        </div>
        <div className="bootTrack" role="progressbar" aria-label="Memuat game">
          <i />
        </div>
        <small>MENYIAPKAN LINTASAN</small>
      </div>
    </>
  )
}
