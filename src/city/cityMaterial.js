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

        if (upFace < 0.7 && vWorldPos.y > 5.0) {
          vec2 cell = floor(wallUv * uWinScale);
          vec2 inCell = fract(wallUv * uWinScale);

          // ~2.2 m of glass across a 3.2 m cell (0.6875), ~2.4 m of the
          // 3.6 m cell vertically. Crisp step edges, no soft margins.
          vec2 winFrac = vec2(0.6875, 0.66);
          vec2 d = abs(inCell - 0.5) - winFrac * 0.5;
          // Sharpen with fwidth so the edge stays crisp at any distance.
          vec2 aa = fwidth(inCell) * 1.5 + 1e-4;
          vec2 s = smoothstep(-aa, aa, d);
          float inWindow = 1.0 - max(s.x, s.y);

          // Per-cell lit pick: about 40% of windows glow, stable across frames.
          float lit = step(rcHash(cell), 0.4);

          if (inWindow > 0.001) {
            // ---- Day: glass slightly darker blue-grey than the wall. ----
            // Only the DAYTIME pattern fades with distance; night lights don't.
            float dayFade = 1.0 - smoothstep(900.0, 1200.0, vViewDist);
            vec3 dayGlass = diffuseColor.rgb * vec3(0.58, 0.66, 0.80);
            diffuseColor.rgb = mix(diffuseColor.rgb, dayGlass, inWindow * dayFade * (1.0 - uNight));

            // ---- Night: walls go dark, lit windows glow warm yellow. ----
            // Unlit glass is dark blue-grey; the wall between windows also
            // darkens so no cream shows at night.
            vec3 darkWall = diffuseColor.rgb * 0.12;
            vec3 darkGlass = vec3(0.05, 0.08, 0.12);
            diffuseColor.rgb = mix(
              diffuseColor.rgb,
              mix(darkWall, darkGlass, inWindow),
              uNight
            );

            // Lit windows: warm yellow (#ffcf7a) emissive, NO distance fade
            // so far buildings still show small yellow dots of light.
            vec3 litColor = vec3(1.0, 0.81, 0.478);
            totalEmissiveRadiance += litColor * (uNight * lit * inWindow * 1.7);
          } else {
            // Wall between windows: dark at night, not cream.
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.12, uNight);
          }
        } else {
          // Roofs and low walls also darken at night.
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.12, uNight);
        }
        `
      );
  };

  return material;
}
