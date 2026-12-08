import { useState } from 'react'
import { date } from '../lib/format'
import { useStore } from '../lib/store'
import { useToast } from '../lib/toast'
import Icon from './Icons'
import { Stars, StarInput } from './Stars'

export default function Reviews({ listing }) {
  const { user, reviewsFor, ratingFor, orderFor, isOwner, addReview, deleteReview } = useStore()
  const toast = useToast()
  const reviews = reviewsFor(listing.id)
  const rating = ratingFor(listing.id)
  const mine = reviews.find((r) => r.authorId && r.authorId === user?.id)
  const canReview = !!user && !isOwner(listing) && !!orderFor(listing.id) && !mine
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    try {
      addReview({ listingId: listing.id, rating: stars, text })
      setStars(0)
      setText('')
      setError('')
      toast('Thanks for your review.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="stack gap-24" aria-labelledby="reviews-h">
      <div className="row between wrap gap-12">
        <h2 id="reviews-h">Reviews</h2>
        {rating.count > 0 && (
          <div className="row gap-8">
            <Stars value={rating.avg} size={18} />
            <strong>{rating.avg.toFixed(1)}</strong>
            <span className="muted small">{rating.count} review{rating.count === 1 ? '' : 's'}</span>
          </div>
        )}
      </div>

      {canReview && (
        <form className="card pad stack gap-16" onSubmit={submit}>
          <div className="stack gap-4"><strong>Rate this purchase</strong><span className="small muted">Only verified buyers can leave a review.</span></div>
          <StarInput value={stars} onChange={setStars} />
          <label className="field">
            <span className="sr-only">Your review</span>
            <textarea className="textarea" style={{ minHeight: 96 }} maxLength={600} placeholder="What did you find useful? (optional)" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {error && <span className="error" role="alert">{error}</span>}
          <div><button className="btn primary" type="submit">Post review</button></div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="muted">No reviews yet. Be the first after you unlock this.</p>
      ) : (
        <div className="list">
          {reviews.map((r) => (
            <article key={r.id} className="review stack gap-8">
              <div className="row between gap-12 wrap">
                <div className="row gap-8 wrap">
                  <Stars value={r.rating} />
                  <strong>{r.author}</strong>
                  {r.verified && <span className="badge ok"><Icon name="check" size={11} strokeWidth={2.5} />Verified buyer</span>}
                </div>
                <span className="small muted">{date(r.at)}</span>
              </div>
              {r.text && <p>{r.text}</p>}
              {r.authorId && r.authorId === user?.id && (
                <button className="link small row gap-8" style={{ alignSelf: 'flex-start' }} onClick={() => deleteReview(r.id)}><Icon name="trash" size={13} />Delete my review</button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
