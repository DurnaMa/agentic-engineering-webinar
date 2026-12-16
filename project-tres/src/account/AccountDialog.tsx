import { useEffect, useState } from 'react'
import { Modal } from '../components/Modal'
import { errorMessage } from './errors'
import { FormError } from './FormField'
import { STATS_CATEGORY_LABELS, totalStats, winRate } from './stats'
import type { AccountProfile, AccountService, StatsSnapshot } from './types'
import { useAsyncAction } from './useAsyncAction'

interface AccountDialogProps {
  open: boolean
  service: AccountService
  profile: AccountProfile | null
  onClose: () => void
  onNotice: (message: string) => void
}

const formatRate = (played: number, won: number) => {
  const rate = winRate(played, won)
  return rate === null ? '–' : `${rate} %`
}

const STATS_COLUMNS = ['Gespielt', 'Gewonnen', 'Verloren', 'Quote'] as const

/**
 * One mode of the statistics. On narrow screens the row becomes a small card, so every value
 * carries its column name; the explicit roles keep it a table for screen readers (Epic 5).
 */
interface StatsRowProps {
  label: string
  played: number
  won: number
  isTotal?: boolean
}

function StatsRow({ label, played, won, isTotal = false }: StatsRowProps) {
  const values = [played, won, played - won, formatRate(played, won)]
  return (
    <tr role="row" className={`stats-table__row ${isTotal ? 'stats-table__row--total' : ''}`}>
      <th scope="row" role="rowheader" className="stats-table__row-header">
        {label}
      </th>
      {values.map((value, column) => (
        <td
          key={STATS_COLUMNS[column]}
          role="cell"
          className="stats-table__cell"
          data-label={STATS_COLUMNS[column]}
        >
          {value}
        </td>
      ))}
    </tr>
  )
}

function StatsTable({ stats }: { stats: StatsSnapshot }) {
  const total = totalStats(stats)
  return (
    <>
      <table className="stats-table" role="table">
        <caption className="visually-hidden">Deine Runden nach Modus</caption>
        <thead role="rowgroup" className="stats-table__head">
          <tr role="row">
            <th scope="col" role="columnheader" className="stats-table__column-header">
              Modus
            </th>
            {STATS_COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                role="columnheader"
                className="stats-table__column-header"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="stats-table__group">
          {stats.perDifficulty.map((row) => (
            <StatsRow
              key={row.difficulty}
              label={STATS_CATEGORY_LABELS[row.difficulty]}
              played={row.played}
              won={row.won}
            />
          ))}
        </tbody>
        <tfoot role="rowgroup" className="stats-table__group">
          <StatsRow label="Gesamt" played={total.played} won={total.won} isTotal />
        </tfoot>
      </table>
      <dl className="stats-streaks">
        <div>
          <dt>Aktuelle Siegesserie</dt>
          <dd>{stats.currentStreak}</dd>
        </div>
        <div>
          <dt>Längste Siegesserie</dt>
          <dd>{stats.bestStreak}</dd>
        </div>
      </dl>
    </>
  )
}

/** Loads the statistics once per mount; the dialog content mounts each time it opens. */
function useStats(service: AccountService) {
  const [stats, setStats] = useState<StatsSnapshot | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    service.loadStats().then(
      (loaded) => active && setStats(loaded),
      (error: unknown) => active && setLoadError(errorMessage(error)),
    )
    return () => {
      active = false
    }
  }, [service])
  return { stats, loadError }
}

function StatsSection({ service }: { service: AccountService }) {
  const { stats, loadError } = useStats(service)
  if (stats) return <StatsTable stats={stats} />
  return <p aria-busy={!loadError}>{loadError ?? 'Statistik wird geladen …'}</p>
}

export function AccountDialog({ open, service, profile, onClose, onNotice }: AccountDialogProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { pending, error, run } = useAsyncAction()

  const close = () => {
    setConfirmDelete(false)
    onClose()
  }
  const signOut = () =>
    run(async () => {
      await service.signOut()
      close()
    })
  const deleteAccount = () =>
    run(async () => {
      await service.deleteAccount()
      onNotice('Dein Account und alle Daten wurden gelöscht.')
      close()
    })

  return (
    <Modal open={open} title="Mein Konto" onClose={close}>
      <p className="account-summary">
        Angemeldet als <strong>{profile?.displayName}</strong>
        <span className="account-summary__email">{profile?.email}</span>
      </p>
      <StatsSection service={service} />
      <FormError message={error} />
      {confirmDelete ? (
        <div className="account-danger" role="group" aria-label="Account löschen">
          <p>
            Account und gesamte Statistik endgültig löschen? Das lässt sich nicht rückgängig machen.
          </p>
          <div className="modal__actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setConfirmDelete(false)}
              autoFocus
            >
              Behalten
            </button>
            <button
              type="button"
              className="button button--danger"
              onClick={deleteAccount}
              disabled={pending}
            >
              Endgültig löschen
            </button>
          </div>
        </div>
      ) : (
        <div className="modal__actions modal__actions--spread">
          <button
            type="button"
            className="link-button link-button--danger"
            onClick={() => setConfirmDelete(true)}
          >
            Account löschen
          </button>
          <span className="modal__actions-group">
            <button
              type="button"
              className="button button--ghost"
              onClick={signOut}
              disabled={pending}
            >
              Abmelden
            </button>
            <button type="button" className="button button--primary" onClick={close} autoFocus>
              Schließen
            </button>
          </span>
        </div>
      )}
    </Modal>
  )
}
