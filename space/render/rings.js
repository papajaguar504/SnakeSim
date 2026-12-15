// A planet's rings: flat bands over its equator. A child of the planet's mesh, so they lean with it.
import * as THREE from 'three';
import { VIEW } from '../core/config.js';

// Rings are unlit (a cloud of ice glints from any angle), but the planet's own shadow falls across them. The star is at
// the origin, so the way to it is minus the planet's position. Simplified: the planet is taken as a ball, the rings throw
// no shadow on it, and both faces look alike.
const VERTEX = `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vFromCentre;
varying vec3 vToStar;
void main() {
  vFromCentre = mat3(modelMatrix) * position;
  vToStar = -modelMatrix[3].xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`;

const FRAGMENT = `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
uniform float uRadius;
uniform float uShadow;
varying vec3 vFromCentre;
varying vec3 vToStar;
void main() {
  #include <logdepthbuf_fragment>
  vec3 toStar = normalize(vToStar);
  float along = dot(vFromCentre, toStar);
  bool shaded = along < 0.0 && length(vFromCentre - along * toStar) < uRadius;
  gl_FragColor = vec4(uColor * (shaded ? uShadow : 1.0), uOpacity);
  #include <colorspace_fragment>
}`;

// radius: the planet's equatorial radius. bands: [inner, outer, color, opacity], the first two in planet radii.
export function ringMesh(radius, bands) {
  const rings = new THREE.Group();
  for (const [inner, outer, color, opacity] of bands) {
    const geometry = new THREE.RingGeometry(inner * radius, outer * radius, VIEW.RING_SEGMENTS);
    geometry.rotateX(-Math.PI / 2);   // into the equator's plane
    const band = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uRadius: { value: radius }, uShadow: { value: VIEW.RING_SHADOW } },
    }));
    band.renderOrder = 1;   // after the orbit lines, so a line behind a ring is dimmed by it
    rings.add(band);
  }
  return rings;
}
