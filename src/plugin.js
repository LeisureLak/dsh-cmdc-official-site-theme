// Command Code theme for DeepSeek Harness — client half.
//
// The host persists only light/dark/system, so the chosen Command Code variant
// is remembered in localStorage and re-applied on every start. The host's own
// Appearance row stays authoritative: picking light, dark or system there turns
// this theme off instead of letting the two fight.

const React = require('react')
const h = React.createElement

const inject = ['theme', 'slots', 'locale']
const NS = 'theme-commandcode'
const STORAGE_KEY = 'dsh-theme-commandcode:preference'
const DARK_ID = 'commandcode-dark'
const LIGHT_ID = 'commandcode-light'
const STYLE_ID = 'dsh-theme-commandcode'
const BUILTIN = ['light', 'dark', 'system']

const DICTIONARIES = {
  zh: {
    title: 'Command Code 主题',
    description: '纯黑画布、1px 直角边框、Geist 字体与等宽数字。开启时锁定本主题，关闭后回到系统外观。',
    dark: '深色',
    light: '浅色',
    on: '已启用，点击关闭',
    off: '已关闭，点击启用',
  },
  en: {
    title: 'Command Code theme',
    description: 'Pure-black canvas, 1px square borders and Geist type. While it is on, it owns the theme; turn it off to go back to the host appearance.',
    dark: 'Dark',
    light: 'Light',
    on: 'On — click to turn off',
    off: 'Off — click to turn on',
  },
}
const FALLBACK_TEXT = DICTIONARIES.en

function readStored() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const value = JSON.parse(raw)
    if (value === null || typeof value !== 'object') return null
    return {
      enabled: value.enabled !== false,
      variant: value.variant === 'light' ? 'light' : 'dark',
      fallback: BUILTIN.indexOf(value.fallback) >= 0 ? value.fallback : 'dark',
    }
  } catch {
    return null
  }
}

function writeStored(value) {
  try {
    if (value === null) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // A browser that refuses storage still gets the theme for this session.
  }
}

function installStyle() {
  if (typeof document === 'undefined' || document.head === null) return () => {}
  let element = document.getElementById(STYLE_ID)
  if (element === null) {
    element = document.createElement('style')
    element.id = STYLE_ID
    element.textContent = DETAIL_CSS
    document.head.appendChild(element)
  }
  return () => {
    if (element.parentNode !== null) element.parentNode.removeChild(element)
  }
}

const builtinOf = preference => (BUILTIN.indexOf(preference) >= 0 ? preference : null)

/** One store in front of the theme service: it remembers the choice and keeps React in sync. */
function createController(theme) {
  let state = readStored()
  if (state === null) {
    state = { enabled: true, variant: 'dark', fallback: builtinOf(theme.getTheme().preference) || 'dark' }
    writeStored(state)
  }
  const listeners = new Set()
  let snapshot = null
  // The host re-asserts its own stored preference whenever the settings section
  // is adopted, which is not the user changing anything. While this theme is on
  // it stays on: the row in Settings is the switch, and a burst guard keeps a
  // pathological host from making the two spin.
  let heals = 0
  let healFrom = 0

  const emit = () => {
    for (const listener of Array.from(listeners)) {
      try {
        listener()
      } catch (error) {
        console.error('[commandcode] listener failed', error)
      }
    }
  }

  const read = () => {
    const live = theme.getTheme()
    const active = live.preference === LIGHT_ID ? 'light' : live.preference === DARK_ID ? 'dark' : null
    const next = {
      enabled: active !== null,
      variant: active === null ? state.variant : active,
      scheme: live.active.colorScheme,
      preference: live.preference,
    }
    if (snapshot !== null && snapshot.enabled === next.enabled && snapshot.variant === next.variant && snapshot.scheme === next.scheme && snapshot.preference === next.preference) return snapshot
    snapshot = Object.freeze(next)
    return snapshot
  }

  const paint = (retried) => {
    if (!state.enabled) return
    try {
      theme.setTheme(state.variant === 'light' ? LIGHT_ID : DARK_ID)
    } catch (error) {
      // Registration can land a tick after the controller mounts; retry quietly once.
      if (!retried) {
        window.setTimeout(() => paint(true), 80)
        return
      }
      console.warn('[commandcode] could not apply the theme', error)
    }
  }

  const persist = next => {
    state = { enabled: next.enabled, variant: next.variant, fallback: next.fallback }
    writeStored(state)
    read()
    emit()
  }

  const setEnabled = enabled => {
    if (enabled) {
      state = { enabled: true, variant: state.variant, fallback: state.fallback }
      writeStored(state)
      paint()
      read()
      emit()
      return
    }
    const fallback = builtinOf(theme.getTheme().preference) || state.fallback || 'dark'
    state = { enabled: false, variant: state.variant, fallback }
    writeStored(state)
    try {
      theme.setTheme(fallback)
    } catch (error) {
      console.warn('[commandcode] could not restore the host theme', error)
    }
    read()
    emit()
  }

  return {
    read,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /** Compare once and notify only on a real change: a cheap safety net for a missed event. */
    tick() {
      const before = snapshot
      read()
      if (before !== snapshot) emit()
    },
    setVariant(variant) {
      const next = { enabled: true, variant: variant === 'light' ? 'light' : 'dark', fallback: state.fallback }
      persist(next)
      paint()
      read()
      emit()
    },
    setEnabled,
    mount() {
      read()
      paint()
    },
    /** React to any theme change, including the host's own Appearance row. */
    observe(live) {
      const builtin = builtinOf(live.preference)
      if (builtin !== null && state.enabled) {
        const now = Date.now()
        if (healFrom === 0 || now - healFrom > 3000) {
          healFrom = now
          heals = 0
        }
        if (heals < 20) {
          heals += 1
          paint()
          return
        }
        // The host is rewriting the preference in a loop: stop competing with it.
        console.warn('[commandcode] the host keeps rewriting the theme preference; leaving its choice in place')
        state = { enabled: false, variant: state.variant, fallback: builtin === 'system' ? state.fallback : builtin }
        writeStored(state)
      }
      read()
      emit()
    },
  }
}

const ROW_STYLE = {
  row: { display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 0', borderBottom: '0.5px solid var(--dsw-alias-border-l2)' },
  head: { display: 'flex', alignItems: 'center', gap: 16 },
  text: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 },
  title: { fontSize: 14, lineHeight: '20px', color: 'var(--dsw-alias-label-primary)', letterSpacing: '-0.01em' },
  description: { fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)' },
  tiles: { display: 'flex', gap: 8 },
  toggle: on => ({
    position: 'relative',
    flex: '0 0 auto',
    width: 44,
    height: 24,
    padding: 0,
    cursor: 'pointer',
    borderRadius: 0,
    border: '1px solid ' + (on ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-border-l3)'),
    background: on ? 'var(--dsw-alias-label-primary)' : 'transparent',
    transition: 'background 160ms ease, border-color 160ms ease',
  }),
  knob: on => ({
    position: 'absolute',
    top: 3,
    left: on ? 22 : 3,
    display: 'block',
    width: 16,
    height: 16,
    background: on ? 'var(--dsw-alias-bg-base)' : 'var(--dsw-alias-label-tertiary)',
    transition: 'left 160ms cubic-bezier(.4, 0, .2, 1)',
  }),
}

function variantTile(variant, selected, onPick, title) {
  const dark = variant === 'dark'
  const ink = dark ? '#fafafa' : '#09090b'
  const line = dark ? '#3f3f46' : '#d4d4d8'
  const edge = selected ? ink : 'var(--dsw-alias-border-l3)'
  return h('button', {
    key: variant,
    type: 'button',
    title,
    'aria-pressed': selected ? 'true' : 'false',
    onClick: () => onPick(variant),
    style: {
      width: 96,
      height: 60,
      padding: '9px 11px',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      borderRadius: 0,
      background: dark ? '#000000' : '#ffffff',
      border: '1px solid ' + edge,
      boxShadow: selected ? '0 0 0 1px ' + ink : 'none',
      transition: 'box-shadow 160ms ease, border-color 160ms ease',
    },
  }, [
    h('span', { key: 'bars', style: { display: 'flex', flexDirection: 'column', gap: 4 } }, [
      h('span', { key: 'a', style: { display: 'block', width: 30, height: 3, background: ink } }),
      h('span', { key: 'b', style: { display: 'block', width: 52, height: 2, background: line } }),
      h('span', { key: 'c', style: { display: 'block', width: 40, height: 2, background: line } }),
    ]),
    h('span', {
      key: 'label',
      style: {
        fontSize: 10,
        lineHeight: '12px',
        letterSpacing: '0.04em',
        color: selected ? ink : (dark ? '#a1a1aa' : '#71717a'),
      },
    }, title),
  ])
}

function CommandCodeRow(props) {
  const api = props.api
  const translate = key => {
    const fallback = FALLBACK_TEXT[key] || key
    try {
      const value = typeof props.t === 'function' ? props.t(key) : ''
      return value === '' || value === undefined || value === null ? fallback : value
    } catch {
      return fallback
    }
  }
  const state = React.useSyncExternalStore(api.subscribe, api.read, api.read)
  React.useEffect(() => {
    const timer = window.setInterval(() => api.tick(), 1200)
    return () => window.clearInterval(timer)
  }, [api])

  const head = h('div', { key: 'head', style: ROW_STYLE.head }, [
    h('div', { key: 'text', style: ROW_STYLE.text }, [
      h('div', { key: 'title', style: ROW_STYLE.title }, translate('title')),
      h('div', { key: 'description', style: ROW_STYLE.description }, translate('description')),
    ]),
    h('button', {
      key: 'toggle',
      type: 'button',
      role: 'switch',
      'aria-checked': state.enabled ? 'true' : 'false',
      'aria-label': translate('title'),
      title: translate(state.enabled ? 'on' : 'off'),
      onClick: () => api.setEnabled(!state.enabled),
      style: ROW_STYLE.toggle(state.enabled),
    }, h('span', { style: ROW_STYLE.knob(state.enabled) })),
  ])

  const body = [head]
  if (state.enabled) {
    body.push(h('div', { key: 'tiles', style: ROW_STYLE.tiles }, [
      variantTile('dark', state.variant === 'dark', api.setVariant, translate('dark')),
      variantTile('light', state.variant === 'light', api.setVariant, translate('light')),
    ]))
  }
  return h('div', { style: ROW_STYLE.row }, body)
}

function apply(ctx) {
  if (typeof document === 'undefined') return
  ctx.effect(() => installStyle(), 'theme-commandcode: detail stylesheet')
  ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'theme-commandcode: dictionaries')
  ctx.inject(['theme', 'slots'], scope => {
    const theme = scope.theme
    const controller = createController(theme)
    const disposers = []
    try {
      disposers.push(theme.register({ id: DARK_ID, colorScheme: 'dark', tokens: CC_DARK }))
      disposers.push(theme.register({ id: LIGHT_ID, colorScheme: 'light', tokens: CC_LIGHT }))
    } catch (error) {
      console.error('[commandcode] registering the themes failed', error)
      return undefined
    }
    controller.mount()
    const bus = ctx.root || ctx
    disposers.push(bus.on('theme/change', snapshot => controller.observe(snapshot)))
    scope.slots.inject('settings.general.item', () => scope.slots.register({
      name: 'settings.general.item',
      id: 'command-code-theme',
      order: 12,
      locale: NS,
      inject: () => ({ api: controller }),
    }, CommandCodeRow))
    return () => {
      for (const dispose of disposers) {
        try {
          if (typeof dispose === 'function') dispose()
        } catch {
          // Nothing left to clean up.
        }
      }
    }
  })
}

module.exports = { inject, apply }
