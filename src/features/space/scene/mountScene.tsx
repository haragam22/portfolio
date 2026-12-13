// Lazy entry for the 3D scene: loaded with import() only on desktop with WebGL, after first paint.
// React is mounted from this external module, so no inline hydration script is needed (CSP).
import { createRoot } from 'react-dom/client';
import { SpaceScene, type SceneProps } from './Scene';

export function mountScene(host: HTMLElement, props: SceneProps): () => void {
  const root = createRoot(host);
  root.render(<SpaceScene {...props} />);
  return () => root.unmount();
}
