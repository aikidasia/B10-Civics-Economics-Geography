import * as THREE from 'three';

export interface WarmupOptions {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  textures?: THREE.Texture[];
}

export async function warmupShaders({
  renderer,
  scene,
  camera,
  textures = [],
}: WarmupOptions): Promise<void> {
  const savedState: Array<{
    obj: THREE.Object3D;
    visible: boolean;
    frustumCulled: boolean;
  }> = [];

  const liveVisibleLights = new Set<THREE.Light>();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE.Light) liveVisibleLights.add(obj);
  });

  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled,
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled,
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });

    for (const tex of textures) renderer.initTexture(tex);
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}
