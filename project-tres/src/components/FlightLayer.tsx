import { motion } from 'motion/react'
import type { AnchorBox, PositionedFlight } from '../hooks/useCardFlights'
import { CardBack, CardFace } from './CardView'
import './FlightLayer.scss'

/** Fallback height of a normal card in rem, where the `--card-height` token cannot be read. */
const CARD_HEIGHT_REM = 6
/** Card width / height of a normal card. */
const CARD_ASPECT = 4 / 6
const DEFAULT_ROOT_FONT_SIZE_PX = 16
const FACE_DOWN_ROTATION_DEG = 180
const FACE_UP_ROTATION_DEG = 0
/** The card turns over in the last part of its flight into the hand. */
const FLIP_KEYFRAMES = [FACE_DOWN_ROTATION_DEG, FACE_DOWN_ROTATION_DEG, FACE_UP_ROTATION_DEG]
const FLIP_TIMES = [0, 0.65, 1]
const FLIGHT_EASING = 'easeInOut' as const
const MS_PER_SECOND = 1000

function convertMsToSeconds(milliseconds: number): number {
  return milliseconds / MS_PER_SECOND
}

/** Height of a normal card in px; it follows the screen height (`--card-height`, Epic 5). */
function readCardHeightPx(): number {
  const rootStyle = getComputedStyle(document.documentElement)
  const tokenPx = parseFloat(rootStyle.getPropertyValue('--card-height'))
  if (tokenPx > 0) return tokenPx
  return CARD_HEIGHT_REM * (parseFloat(rootStyle.fontSize) || DEFAULT_ROOT_FONT_SIZE_PX)
}

/** Translate and scale so the normal-sized card sits centred on the anchor. */
function computePlacement(box: AnchorBox, cardHeight: number) {
  const scale = box.height > 0 ? box.height / cardHeight : 1
  return { x: box.x - (cardHeight * CARD_ASPECT) / 2, y: box.y - cardHeight / 2, scale }
}

function buildFlightAnimation(flight: PositionedFlight, cardHeight: number) {
  const timing = {
    duration: convertMsToSeconds(flight.durationMs),
    delay: convertMsToSeconds(flight.delayMs),
  }
  const startRotation = flight.flipOnArrival ? FACE_DOWN_ROTATION_DEG : FACE_UP_ROTATION_DEG
  return {
    initial: { ...computePlacement(flight.fromBox, cardHeight), rotateY: startRotation },
    animate: {
      ...computePlacement(flight.toBox, cardHeight),
      ...(flight.flipOnArrival ? { rotateY: FLIP_KEYFRAMES } : {}),
    },
    transition: { ...timing, ease: FLIGHT_EASING, rotateY: { ...timing, times: FLIP_TIMES } },
  }
}

function CardFaces({ flight }: { flight: PositionedFlight }) {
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

interface FlyingCardProps {
  flight: PositionedFlight
  cardHeight: number
  onLanded: (flightId: string) => void
}

function FlyingCard({ flight, cardHeight, onLanded }: FlyingCardProps) {
  return (
    <motion.div
      className="flying-card"
      {...buildFlightAnimation(flight, cardHeight)}
      onAnimationComplete={() => onLanded(flight.id)}
    >
      <CardFaces flight={flight} />
    </motion.div>
  )
}

interface FlightLayerProps {
  flights: readonly PositionedFlight[]
  onLanded: (flightId: string) => void
}

/** Cards on their way across the table; decoration only, the game state is already final. */
export function FlightLayer({ flights, onLanded }: FlightLayerProps) {
  if (flights.length === 0) return null
  const cardHeight = readCardHeightPx()
  return (
    <div className="flight-layer" aria-hidden="true">
      {flights.map((flight) => (
        <FlyingCard key={flight.id} flight={flight} cardHeight={cardHeight} onLanded={onLanded} />
      ))}
    </div>
  )
}
