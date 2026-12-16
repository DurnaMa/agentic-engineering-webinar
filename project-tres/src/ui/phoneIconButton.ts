/** BEM classes of a button that shrinks to its symbol on phones (see `_buttons.scss`, Epic 5). */
export interface PhoneIconClasses {
  button: string
  label: string
}

const ICON_ON_PHONE: PhoneIconClasses = {
  button: 'button--icon-on-phone',
  label: 'button__label button__label--hidden-on-phone',
}

const ALWAYS_LABELLED: PhoneIconClasses = { button: '', label: 'button__label' }

export function phoneIconClasses(iconOnlyOnPhones: boolean): PhoneIconClasses {
  return iconOnlyOnPhones ? ICON_ON_PHONE : ALWAYS_LABELLED
}
