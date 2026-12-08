import { TYPES } from '../data/seed'
import { audioSource, fileSize, isHttpUrl, videoSource } from '../lib/format'
import AudioPlayer from './AudioPlayer'
import Icon from './Icons'
import { Prose } from './Preview'

export const typeOf = (l) => (TYPES[l.type] ? l.type : 'text')

export function TypeBadge({ listing }) {
  const type = typeOf(listing)
  return (
    <span className="badge">
      <Icon name={type} size={12} />
      {TYPES[type].label}
    </span>
  )
}

/** One line telling a buyer what they receive, without revealing it. */
export function includes(listing) {
  switch (typeOf(listing)) {
    case 'link':
      return 'A private link, available right after purchase.'
    case 'audio':
      return 'An audio talk you can listen to any time.'
    case 'video':
      return 'A video you can watch any time.'
    case 'files': {
      const n = listing.files?.length ?? 0
      return `${n} downloadable file${n === 1 ? '' : 's'}.`
    }
    default:
      return 'The full written piece.'
  }
}

const ExternalLink = ({ href, children }) => (
  <a className="btn primary" href={href} target="_blank" rel="noopener noreferrer">
    {children}
    <Icon name="external" size={16} />
  </a>
)

/** Renders the paid payload. Only mount this for users with access. */
export default function ContentView({ listing }) {
  const type = typeOf(listing)
  const notes = type !== 'text' && listing.body?.trim() ? <Prose text={listing.body} /> : null

  if (type === 'text') return <Prose text={listing.body || ''} />

  if (type === 'link') {
    const ok = isHttpUrl(listing.url ?? '')
    return (
      <div className="stack gap-24">
        <div className="card pad stack gap-12">
          <span className="eyebrow">Private link</span>
          <p style={{ wordBreak: 'break-all' }}>{ok ? listing.url : 'No link provided.'}</p>
          {ok && <div><ExternalLink href={listing.url}>Open link</ExternalLink></div>}
        </div>
        {notes}
      </div>
    )
  }

  if (type === 'audio') {
    const upload = listing.files?.[0]
    const a = upload ? { kind: 'file', src: upload.data } : audioSource(listing.url ?? '')
    return (
      <div className="stack gap-24">
        {a?.kind === 'file' && (
          <div className="card pad stack gap-12">
            <span className="eyebrow">{upload ? upload.name : 'Audio'}</span>
            <AudioPlayer src={a.src} title={upload?.name} />
          </div>
        )}
        {a?.kind === 'link' && (
          <div className="card pad stack gap-12">
            <span className="eyebrow">Audio</span>
            <div><ExternalLink href={a.src}>Listen</ExternalLink></div>
          </div>
        )}
        {!a && <div className="notice">No audio provided.</div>}
        {notes}
      </div>
    )
  }

  if (type === 'video') {
    const v = videoSource(listing.url ?? '')
    return (
      <div className="stack gap-24">
        {v?.kind === 'embed' && (
          <div className="video">
            <iframe src={v.src} title={listing.title} allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          </div>
        )}
        {v?.kind === 'file' && <video className="video" src={v.src} controls preload="metadata" />}
        {v?.kind === 'link' && (
          <div className="card pad stack gap-12">
            <span className="eyebrow">Video</span>
            <div><ExternalLink href={v.src}>Watch video</ExternalLink></div>
          </div>
        )}
        {!v && <div className="notice">No video link provided.</div>}
        {notes}
      </div>
    )
  }

  return (
    <div className="stack gap-24">
      <div className="card list">
        {(listing.files ?? []).map((f) => (
          <div key={f.name} className="item">
            <span className="tile"><Icon name="files" size={18} /></span>
            <div className="grow">
              <h3>{f.name}</h3>
              <p className="small muted">{fileSize(f.size)}</p>
            </div>
            <a className="btn sm primary" href={f.data} download={f.name}><Icon name="download" size={15} />Download</a>
          </div>
        ))}
      </div>
      {notes}
    </div>
  )
}
