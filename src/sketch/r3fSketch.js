import React from 'https://cdn.skypack.dev/react@18.2.0?min';
import { createRoot } from 'https://cdn.skypack.dev/react-dom@18.2.0/client?min';
import { Canvas, useFrame } from 'https://cdn.skypack.dev/@react-three/fiber?min';
import * as THREE from 'https://unpkg.com/three@0.155.0/build/three.module.js';

// Utility functions
function lerp(a, b, t) { return a * (1 - t) + b * t; }
function constrain(x, lo, hi) { return Math.min(Math.max(x, lo), hi); }
function map(value, istart, istop, ostart, ostop, clamp) {
  let val = ostart + (ostop - ostart) * ((value - istart) / (istop - istart));
  if (!clamp) return val;
  return ostart < ostop ? Math.min(Math.max(val, ostart), ostop) : Math.min(Math.max(val, ostop), ostart);
}
function rgbArrayToHex(arr) {
  const hex = arr.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  return `#${hex}`;
}

// Recursive fractal tree component
function FractalTree(props) {
  const depth = props.depth;
  const size = props.size;
  const position = props.position;
  if (depth <= 0) return null;
  const config = window.config;
  const half = size / 2;
  const angleRad = (config.branchAngle * Math.PI) / 180;

  // Base square corners
  const p1 = [-half, -half];
  const p2 = [ half, -half];
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  const nextSize = size * config.scaleFactor;
  const leftEnd = [p1[0] + length * Math.cos(angleRad), p1[1] + length * Math.sin(angleRad)];
  const rightEnd = [p2[0] + length * Math.cos(-angleRad), p2[1] + length * Math.sin(-angleRad)];

  // Colors
  const fillArr = (config.fillType === 'solid' || config.fillType === 'gradient')
    ? (depth === 1 ? config.baseColor : config.brandColor)
    : null;
  const outlineArr = config.brandColor;
  const fillHex = fillArr ? rgbArrayToHex(fillArr) : null;
  const outlineHex = rgbArrayToHex(outlineArr);

  // Square mesh
  const square = React.createElement('mesh', { position: position },
    React.createElement('planeGeometry', { args: [size, size] }),
    config.fillType === 'outline'
      ? React.createElement('meshBasicMaterial', { color: outlineHex, wireframe: true })
      : React.createElement('meshStandardMaterial', { color: fillHex, side: THREE.DoubleSide })
  );

  // Recursive branches
  const leftBranch = React.createElement(FractalTree, {
    depth: depth - 1,
    size: nextSize,
    position: [leftEnd[0], leftEnd[1], 0]
  });
  const rightBranch = React.createElement(FractalTree, {
    depth: depth - 1,
    size: nextSize,
    position: [rightEnd[0], rightEnd[1], 0]
  });

  return React.createElement('group', { }, square, leftBranch, rightBranch);
}

// Wrapper to determine current depth from scroll
function TreeWrapper() {
  const [currentDepth, setCurrentDepth] = React.useState(window.config.startDepth);
  const config = window.config;
  useFrame(() => {
    const scrollY = window.scrollY;
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const prog = constrain(scrollY / maxScroll, 0, 1);
    const norm = constrain(map(prog * 100, config.growthStart, config.growthEnd, 0, 1), 0, 1);
    const newDepth = Math.floor(map(norm, 0, 1, config.startDepth, config.maxDepth));
    if (newDepth !== currentDepth) setCurrentDepth(newDepth);
  });
  return React.createElement(FractalTree, {
    depth: currentDepth,
    size: window.config.startingSize,
    position: [0, 0, 0]
  });
}

// Scene component
function Scene() {
  const config = window.config;
  const groupRef = React.useRef();
  useFrame(() => {
    const scroll = window.scrollY;
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const prog = constrain(scroll / maxScroll, 0, 1);
    const x = map(config.xPosition, 0, 100, -window.innerWidth/2, window.innerWidth/2);
    const y = map(config.yPosition, 0, 100, -window.innerHeight/2, window.innerHeight/2);
    const z = config.zPosition || 0;
    const zoom = map(prog, 0, 1, 1, config.maxZoom);
    const group = groupRef.current;
    if (group) {
      group.position.set(x, y, z);
      group.scale.set(zoom, zoom, zoom);
      group.rotation.x = THREE.MathUtils.degToRad(config.rotationX);
      group.rotation.y = THREE.MathUtils.degToRad(config.rotationY);
      group.rotation.z = THREE.MathUtils.degToRad(config.rotationZ);
    }
  });

  return React.createElement(React.Fragment, null,
    React.createElement('ambientLight', { intensity: config.enableLighting ? config.lightIntensity/100 : 0 }),
    React.createElement('directionalLight', { position: [1,1,2], intensity: config.enableLighting ? config.lightIntensity/100 : 0 }),
    React.createElement('group', { ref: groupRef }, React.createElement(TreeWrapper))
  );
}

// Initialize and mount R3F sketch
window.initializeR3fSketch = function() {
  const old = document.getElementById('r3f-root');
  if (old) old.remove();
  const container = document.createElement('div');
  container.id = 'r3f-root';
  document.body.appendChild(container);
  const root = createRoot(container);
  window.__r3fInstance = root;
  root.render(
    React.createElement(Canvas, {
      gl: { antialias: true },
      style: { position:'fixed', top:0, left:0, width:'100%', height:'100%', zIndex:-1, pointerEvents:'none' },
      camera: { position:[0,0,800], fov:60, near:0.1, far:2000 }
    },
    React.createElement(Scene))
  );
}; 