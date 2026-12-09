import * as THREE from 'three';

let cachedSoftwareGl = null;

export function detectSoftwareWebGL() {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;

  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = false;
  }

  return cachedSoftwareGl;
}

/**
 * Software-WebGL frame pacing: wait for GPU/CPU fence completion before scheduling next frame.
 */
export function afterSoftwareDraw(renderer, cb, timerRef) {
  const gl = renderer.getContext();
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        timerRef.current = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timerRef.current = window.setTimeout(cb, 80);
      }
    };
    timerRef.current = window.setTimeout(poll, 5);
    return;
  }
  timerRef.current = window.setTimeout(cb, 80);
}

export function disposeSceneResources(root) {
  if (!root) return;

  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      materials.forEach((mat) => {
        if (!mat) return;
        for (const key of Object.keys(mat)) {
          const value = mat[key];
          if (value && typeof value === 'object' && typeof value.dispose === 'function' && value.isTexture) {
            value.dispose();
          }
        }
        mat.dispose();
      });
    }
  });
}
