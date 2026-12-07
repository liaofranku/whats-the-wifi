export function WifiIcon({ connected, size = 64 }: { connected: boolean; size?: number }) {
  const arcOpacity = connected ? 1 : 0.55
  return (
    <svg className={`wifi-icon ${connected ? 'is-on' : ''}`} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label={connected ? 'Connected' : 'Not connected'}>
      <path d="M2 8.5a15 15 0 0 1 20 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={arcOpacity} />
      <path d="M5 12a10 10 0 0 1 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={arcOpacity} />
      <path d="M8.5 15.5a5 5 0 0 1 7 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={arcOpacity} />
      <circle cx="12" cy="19" r="1.4" fill="currentColor" />
      {!connected && <path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  )
}
