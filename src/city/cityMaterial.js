// Shared city material: a MeshStandardMaterial patched with onBeforeCompile so
// every wall shows a window grid computed from WORLD position and WORLD normal
// (works for InstancedMesh too — three injects instance transforms before our
// code runs). Glass only above 5 m. At night (shared uNight uniform, driven by
// the day/night hooks) about half the windows glow warm yellow, picked by a
// hash of the cell so the pattern is stable across frames.
//
// Options:
//   win: 0 disables windows entirely (malls, podiums, ground pieces)

import * as THREE from 'three';
import { onDayNight } from '../ui/dayNight.js';

const nightUniform = { value: 0 };
onDayNight((day) => {
  nightUniform.value = day ? 0 : 1;
});

const GLSL_HELPERS = /* glsl */`
  float rcHash(vec2 c) {
    int h = int(c.x) * 374761393 + int(c.y) * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return fract(float(h) / 4294967296.0);
  }
`;

export function cityMat(color, options = {}) {
  const { win = 1, roughness = 0.9, metalness = 0.05 } = options;

  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });

  if (!win) return material; // plain material, no shader patch

  const uniforms = {
    uNight: nightUniform,
    uWinScale: { value: new THREE.Vector2(1 / 3.2, 1 / 3.6) }, // cells per metre
  };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = uniforms.uNight;
    shader.uniforms.uWinScale = uniforms.uWinScale;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */`
        #include <common>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vViewDist;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */`
        #include <worldpos_vertex>
        #ifdef USE_INSTANCING
          // InstancedMesh: fold the instance transform into world position/normal.
          vWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
        #else
          vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        #endif
        vViewDist = length((viewMatrix * vec4(vWorldPos, 1.0)).xyz);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */`
        #include <common>
        uniform float uNight;
        uniform vec2 uWinScale;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vViewDist;
        ${GLSL_HELPERS}
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */`
        #include <emissivemap_fragment>

        // Window grid from world position projected on the wall plane.
        // A wall's horizontal axis is perpendicular to its world normal
        // (horizontal component); vertical is world Y.
        vec3 n = normalize(vWorldNormal);
        vec2 wallUv;
        float upFace = abs(n.y);
        if (upFace > 0.7) {
          // Roof: no windows.
          wallUv = vec2(0.0);
        } else {
          vec3 hAxis = normalize(vec3(n.z, 0.0, -n.x));
          wallUv = vec2(dot(vWorldPos, hAxis), vWorldPos.y);
        }

        // Fade the window pattern out with distance so far buildings read as
        // clean masses instead of pixel noise (gone by ~900 m).
        float winFade = 1.0 - smoothstep(600.0, 900.0, vViewDist);

        if (upFace < 0.7 && vWorldPos.y > 5.0 && winFade > 0.001) {
          vec2 cell = floor(wallUv * uWinScale);
          vec2 inCell = fract(wallUv * uWinScale);

          // ~2.2 m of glass across a 3.2 m cell (0.6875), ~2.4 m of the
          // 3.6 m cell vertically. Crisp step edges, no soft margins.
          vec2 winFrac = vec2(0.6875, 0.66);
          vec2 d = abs(inCell - 0.5) - winFrac * 0.5;
          // Sharpen with fwidth so the edge stays crisp at any distance.
          vec2 aa = fwidth(inCell) * 1.5 + 1e-4;
          vec2 s = smoothstep(-aa, aa, d);
          float inWindow = (1.0 - max(s.x, s.y)) * winFade;

          if (inWindow > 0.001) {
            // Glass: slightly darker blue-grey than the wall.
            diffuseColor.rgb = mix(
              diffuseColor.rgb,
              diffuseColor.rgb * vec3(0.62, 0.70, 0.82),
              inWindow
            );

            // Night: about half the windows glow warm yellow (stable per cell).
            float lit = step(rcHash(cell), 0.5);
            float glow = uNight * lit * inWindow;
            totalEmissiveRadiance += vec3(1.0, 0.75, 0.38) * glow * 1.6;
          }
        }
        `
      );
  };

  return material;
}
