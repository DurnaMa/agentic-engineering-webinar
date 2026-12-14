import { COLORS, type Color } from '../game/types'
import { COLOR_INFO } from '../ui/texts'
import { ColorShape } from './ColorShape'
import { Modal } from './Modal'

interface ColorPickerDialogProps {
  open: boolean
  onPick: (color: Color) => void
  onCancel: () => void
}

export function ColorPickerDialog({ open, onPick, onCancel }: ColorPickerDialogProps) {
  return (
    <Modal open={open} title="Welche Farbe soll gelten?" onClose={onCancel}>
      <div className="color-picker">
        {COLORS.map((color, index) => (
          <button
            key={color}
            type="button"
            className={`color-picker__option color-picker__option--${color}`}
            onClick={() => onPick(color)}
            autoFocus={index === 0}
          >
            <span className="color-picker__shape">
              <ColorShape color={color} />
            </span>
            {COLOR_INFO[color].name}
          </button>
        ))}
      </div>
      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
    </Modal>
  )
}
