// Pieces of the dashboard's own look, for the documentation's start page: the
// verdict headline with its rack of lamps, and the overview tiles that Settings
// opens on. Plain markup and CSS classes from custom.css; no images needed.
import React from 'react';
import DocusaurusLink from '@docusaurus/Link';
import {useActiveVersion} from '@docusaurus/plugin-content-docs/client';

// A link to a page of this site, written as /concepts/sensors, that stays in the
// version being read: under /dev/ it leads to /dev/concepts/sensors.
function Link({to, ...props}) {
  const version = useActiveVersion();
  const inside = to.startsWith('/') && version;
  return <DocusaurusLink to={inside ? version.path.replace(/\/$/, '') + to : to} {...props} />;
}

const LAMPS = ['ok', 'ok', 'ok', 'warn', 'ok', 'maint', 'ok', 'ok', 'crit', 'ok', 'ok', 'paused', 'ok', 'ok'];

export function Rack({lamps = LAMPS}) {
  return (
    <div className="pg-rack" aria-hidden="true">
      {lamps.map((s, i) => <i key={i} className={`pg-lamp pg-${s}`} />)}
    </div>
  );
}

export function Hero({release, releaseTo, title, lede, children}) {
  return (
    <section className="pg-hero">
      {release && (
        <Link className="pg-release" to={releaseTo}>
          <b>{release.split(':')[0]}</b>
          <span>{release.split(':').slice(1).join(':').trim()}</span>
        </Link>
      )}
      <h1 className="pg-verdict">{title}</h1>
      <p className="pg-lede">{lede}</p>
      <Rack />
      <div className="pg-actions">{children}</div>
    </section>
  );
}

export function Button({to, primary, children}) {
  return <Link className={`pg-btn${primary ? ' pg-btn-primary' : ''}`} to={to}>{children}</Link>;
}

const ICONS = {
  start: <path d="M3 13 13 3M6 3h7v7" />,
  concepts: <><circle cx="8" cy="8" r="5.8" /><path d="M8 5v3.2l2 1.4" /></>,
  config: <><path d="M2.4 5.2h11.2M2.4 10.8h11.2" /><circle cx="5.7" cy="5.2" r="1.7" /><circle cx="10.3" cy="10.8" r="1.7" /></>,
  ops: <><rect x="1.5" y="2.5" width="13" height="3.5" rx="1" /><path d="M3 6v6.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6M6.5 9.2h3" /></>,
  reference: <><path d="M3 2.5h7l3 3v8H3Z" /><path d="M10 2.5v3h3M5.5 8.5h5M5.5 11h3.5" /></>,
  dev: <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />,
  look: <><circle cx="8" cy="8" r="6" /><path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor" /></>,
  alerts: <><path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3Z" /><path d="M6.5 14h3" /></>,
  status: <><circle cx="3.7" cy="8" r="1.9" /><circle cx="12.3" cy="3.7" r="1.9" /><circle cx="12.3" cy="12.3" r="1.9" /><path d="M5.4 7.1 10.7 4.7M5.4 8.9 10.7 11.3" /></>,
};

export function Tiles({children}) {
  return <div className="pg-tiles">{children}</div>;
}

export function Tile({to, icon, hue = 'blue', title, chips = [], children}) {
  return (
    <Link className={`pg-tile pg-hue-${hue}`} to={to}>
      <span className="pg-tile-icon">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
      </span>
      <strong>{title}</strong>
      <span className="pg-tile-text">{children}</span>
      {chips.length > 0 && (
        <span className="pg-chips">{chips.map((c) => <span key={c}>{c}</span>)}</span>
      )}
    </Link>
  );
}

export function Themes({items}) {
  return (
    <div className="pg-themes">
      {items.map(({src, name}) => (
        <figure key={name}>
          <img src={src} alt={`The dashboard in the ${name} theme.`} width="800" height="500" />
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
