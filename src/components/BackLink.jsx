import { Link } from 'react-router-dom'
import Icon from './Icons'

export default function BackLink({ to, children }) {
  return (
    <Link to={to} className="back">
      <Icon name="arrow-left" size={16} />
      <span>{children}</span>
    </Link>
  )
}
