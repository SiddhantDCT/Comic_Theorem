type Props = { label?: string; size?: 'scene' | 'inline' | 'icon' }
export function NinjaStage({ scene = false }: { scene?: boolean }) {
  return (
    <span className="ninja-stage" aria-hidden="true">
      {scene && (
        <>
          <span className="ninja-moon" />
          <span className="ninja-city" />
          <span className="ninja-road" />
        </>
      )}
      <span className="ninja-sprite" />
    </span>
  )
}

export function Ninja({ label = 'Loading', size = 'scene' }: Props) {
  return (
    <span
      className={'ninja-wait ninja-' + size}
      role={size === 'icon' ? undefined : 'status'}
      aria-hidden={size === 'icon' ? true : undefined}
    >
      <NinjaStage scene={size === 'scene'} />
      {size !== 'icon' && (
        <span className="ninja-label">
          {label}
          <span aria-hidden="true">...</span>
        </span>
      )}
    </span>
  )
}
