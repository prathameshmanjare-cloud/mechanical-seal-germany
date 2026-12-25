// The 3D model needs a browser. The server and the first render show the fallback; the model loads right after.
import { lazy, useSyncExternalStore } from 'react'

const Viewer = lazy(() => import('../studio/SealViewer'))
const never = () => () => {}

export default function SealViewer(props) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false)
  return inBrowser ? <Viewer {...props} /> : null
}
