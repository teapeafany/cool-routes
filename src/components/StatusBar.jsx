export default function StatusBar({ light = false, hidden = false }) {
  if (hidden) return <div className="island" />;
  return (
    <>
      <div className={`statusbar ${light ? 'statusbar--light' : ''}`}>
        <span className="statusbar__time">9:41</span>
        <span className="statusbar__icons" aria-hidden>
          <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor">
            <rect x="0" y="7.5" width="3.2" height="4.5" rx="0.9" />
            <rect x="5" y="5" width="3.2" height="7" rx="0.9" />
            <rect x="10" y="2.5" width="3.2" height="9.5" rx="0.9" />
            <rect x="15" y="0" width="3.2" height="12" rx="0.9" />
          </svg>
          <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
            <path d="M8.5 2.4c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.4 10.4 0 0 0 8.5.7 10.4 10.4 0 0 0 1.1 3.7l1.2 1.2A8.7 8.7 0 0 1 8.5 2.4Z" />
            <path d="M8.5 5.8c1.5 0 2.9.6 3.9 1.6l1.2-1.2a7.2 7.2 0 0 0-10.2 0l1.2 1.2c1-1 2.4-1.6 3.9-1.6Z" />
            <path d="M8.5 9.1c.6 0 1.1.2 1.5.6L8.5 11.3 7 9.7c.4-.4.9-.6 1.5-.6Z" />
          </svg>
          <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
            <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke="currentColor" opacity="0.4" />
            <rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" />
            <path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill="currentColor" opacity="0.45" />
          </svg>
        </span>
      </div>
      <div className="island" />
    </>
  );
}
