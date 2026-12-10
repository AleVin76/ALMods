// A one-cell braille spinner on the surface's own frame clock: it turns while `active`, and only this
// cell redraws; the pane does not.
import type { ClientModule } from 'claude-code'

/** `color` is the still frame's, where motion is off; turning, it runs through SPIN_COLORS. */
type Props = { active: boolean; color: string }
type Ref = { frame: number; active: boolean }
type State = { ref: Ref }

export const SPIN_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'] as const
/** Bright colours it runs through, one every COLOR_FRAMES frames: it catches the eye without flashing. */
export const SPIN_COLORS = ['#ff5f87', '#ffaf00', '#ffff5f', '#5fff87', '#5fffff', '#5fafff', '#d787ff'] as const
const STEP_MS = 80
const COLOR_FRAMES = 3

// The frame index runs over a common multiple of both cycles, so it wraps without a jump.
const CYCLE = SPIN_FRAMES.length * SPIN_COLORS.length * COLOR_FRAMES

const Spinner: ClientModule<Props, State> = (props, surface) => {
  const { Text } = surface.elements
  const ref = surface.state?.ref ?? { frame: 0, active: props.active }
  ref.active = props.active
  if (surface.state === undefined) {
    surface.setState({ ref })
    surface.every(STEP_MS, () => {
      if (ref.active) {
        ref.frame = (ref.frame + 1) % CYCLE
        surface.setState({ ref })
      }
    })
  }
  return (
    <Text color={SPIN_COLORS[Math.floor(ref.frame / COLOR_FRAMES) % SPIN_COLORS.length]} bold>
      {SPIN_FRAMES[ref.frame % SPIN_FRAMES.length]}
    </Text>
  )
}

export default Spinner
