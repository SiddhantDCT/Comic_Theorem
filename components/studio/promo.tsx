import { FrameArt } from './art'
import { starter } from '@/lib/studio'
export default function StudioPanels() {
  return (
    <div className="studio-panels">
      <div>
        <FrameArt frame={starter.frames[0]} animated />
        <FrameArt frame={starter.frames[3]} />
      </div>
      <div>
        <FrameArt frame={{ ...starter.frames[1], scene: 'Impact', sound: 'POW!' }} animated />
      </div>
    </div>
  )
}
