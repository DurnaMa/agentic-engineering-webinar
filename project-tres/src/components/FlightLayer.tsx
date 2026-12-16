import { motion } from 'motion/react'
import type { AnchorBox, PositionedFlight } from '../hooks/useCardFlights'
import { CardBack, CardFace } from './CardView'
import './FlightLayer.scss'

/** Height of a normal card (6rem) in px at the default font size; flights scale from it. */
const CARD_HEIGHT_REM = 6
/** Card width / height of a normal card. */
const CARD_ASPECT = 4 / 6
/** The card turns over in the last part of its flight into the hand. */
const FLIP_TIMES = [0, 0.65, 1]

function rootFontSize(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
}

/** Translate and scale so the normal-sized card sits centred on the anchor. */
function placement(box: AnchorBox, cardHeight: number) {
  const scale = box.height > 0 ? box.height / cardHeight : 1
  return { x: box.x - (cardHeight * CARD_ASPECT) / 2, y: box.y - cardHeight / 2, scale }
}

function Faces({ flight }: { flight: PositionedFlight }) {
  if (!flight.card) return <CardBack />
  if (!flight.flipOnArrival) return <CardFace card={flight.card} />
  return (
    <>
      <span className="flying-card__face">
        <CardFace card={flight.card} />
      </span>
      <span className="flying-card__face flying-card__face--back">
        <CardBack />
      </span>
    </>
  )
}

function FlyingCard({ flight, cardHeight, onLanded }: FlyingCardProps) {
  const seconds = (ms: number) => ms / 1000
  const timing = { duration: seconds(flight.durationMs), delay: seconds(flight.delayMs) }
  const turn = flight.flipOnArrival ? { rotateY: [180, 180, 0] } : {}
  return (
    <motion.div
      className="flying-card"
      initial={{
        ...placement(flight.fromBox, cardHeight),
        rotateY: flight.flipOnArrival ? 180 : 0,
      }}
      animate={{ ...placement(flight.toBox, cardHeight), ...turn }}
      transition={{ ...timing, ease: 'easeInOut', rotateY: { ...timing, times: FLIP_TIMES } }}
      onAnimationComplete={() => onLanded(flight.id)}
    >
      <Faces flight={flight} />
    </motion.div>
  )
}

interface FlyingCardProps {
  flight: PositionedFlight
  cardHeight: number
  onLanded: (flightId: string) => void
}

/** Cards on their way across the table; decoration only, the game state is already final. */
export function FlightLayer({
  flights,
  onLanded,
}: {
  flights: readonly PositionedFlight[]
  onLanded: (flightId: string) => void
}) {
  const cardHeight = CARD_HEIGHT_REM * rootFontSize()
  return (
    <div className="flight-layer" aria-hidden="true">
      {flights.map((flight) => (
        <FlyingCard key={flight.id} flight={flight} cardHeight={cardHeight} onLanded={onLanded} />
      ))}
    </div>
  )
}
