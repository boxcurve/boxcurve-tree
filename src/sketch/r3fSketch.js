import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';

function lerp(a, b, t) {
  return a * (1 - t) + b * t;
}
function constrain(x, lo, hi) {
  return Math.min(Math.max(x, lo), hi);
}
function map(value, istart, istop, ostart, ostop, clamp) {
  let val = ostart + (ostop - ostart) * ((value - istart) / (istop - istart));
  if (!clamp) return val;
  if (ostart < ostop) return Math.min(Math.max(val, ostart), ostop);
  else return Math.min(Math.max(val, ostop), ostart);
}

function getStyle(depth, scrollProgress, config) {
  let fillColor, outlineColor;
  switch(config.fillType) {
    case 'outline':
      fillColor = null;
      outlineColor = config.brandColor;
      break;
    case 'solid':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      outlineColor = null;
      break;
    case 'sidewalls':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      outlineColor = config.brandColor;
      break;
    case 'gradient':
    default:
      const colorIndex = constrain(map(depth, 0, config.maxDepth, 0, config.intermediateColors.length - 1), 0, config.intermediateColors.length - 1);
      const lowerIndex = Math.floor(colorIndex);
      const upperIndex = Math.ceil(colorIndex);
      const blendFactor = colorIndex - lowerIndex;
      if (lowerIndex === upperIndex) {
        fillColor = config.intermediateColors[lowerIndex];
      } else {
        fillColor = [
          lerp(config.intermediateColors[lowerIndex][0], config.intermediateColors[upperIndex][0], blendFactor),
          lerp(config.intermediateColors[lowerIndex][1], config.intermediateColors[upperIndex][1], blendFactor),
          lerp(config.intermediateColors[lowerIndex][2], config.intermediateColors[upperIndex][2], blendFactor)
        ];
      }
      const outlineOpacity = map(scrollProgress, 0.3, 0.7, 255, 0);
      outlineColor = (outlineOpacity > 0) ? [...config.brandColor, outlineOpacity] : null;
      break;
  }
  return { fill: fillColor, outline: outlineColor };
}

function rgbToHex(rgb) {
  if (Array.isArray(rgb)) {
    return '#' + rgb.map(x => {
      const hex = Math.round(x).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }
  return rgb;
}

function BoxcurveTree({ config, scrollProgress, depth, size, position }) {
  // Recursive tree rendering
  if (depth >= config.maxDepth) return null;
  // Calculate points for the current square
  const [x, y, z] = position;
  // Calculate style
  const style = getStyle(depth, scrollProgress, config);
  // Lighting/shading
  let shadeFactor = 1.0;
  if (config.enableLighting) {
    const lightX = (config.lightAngleX * Math.PI) / 180;
    const lightY = (config.lightAngleY * Math.PI) / 180;
    const lightDirZ = Math.cos(lightY) * Math.cos(lightX);
    const lightIntensityFactor = config.lightIntensity / 100;
    shadeFactor = 0.3 + 0.7 * Math.max(0, lightDirZ) * lightIntensityFactor;
  }
  // Fill color
  let color = style.fill ? `rgb(${style.fill.map((c) => Math.round(c * shadeFactor)).join(',')})` : '#fff';
  // Geometry
  const half = size / 2;
  // 2D square in XY plane, centered at (x, y, z)
  // For 3D, you could use box geometry, but for now, use plane
  // Recursion for branches
  const nextSize = size * config.scaleFactor;
  // Calculate branch points
  const angle = config.branchAngle;
  const angleRad = (angle * Math.PI) / 180;
  // p1 and p2 are the top left and top right corners
  const p1 = [x - half, y - half, z];
  const p2 = [x + half, y - half, z];
  // Calculate branch positions
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  // Left branch
  const leftBranch = [
    p1[0] + length * Math.cos(angleRad),
    p1[1] + length * Math.sin(angleRad),
    z
  ];
  // Right branch
  const rightBranch = [
    p2[0] + length * Math.cos(-angleRad),
    p2[1] + length * Math.sin(-angleRad),
    z
  ];
  // Recursively render branches
  return (
    <>
      <mesh position={[x, y, z]}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <BoxcurveTree config={config} scrollProgress={scrollProgress} depth={depth + 1} size={nextSize} position={leftBranch} />
      <BoxcurveTree config={config} scrollProgress={scrollProgress} depth={depth + 1} size={nextSize} position={rightBranch} />
    </>
  );
}

function R3FScene() {
  // Read config and scroll progress from window
  const [config, setConfig] = useState(window.config);
  const [scrollProgress, setScrollProgress] = useState(0);
  useEffect(() => {
    function update() {
      setConfig({ ...window.config });
      const maxScroll = document.body.scrollHeight - window.innerHeight;
      const currentScroll = window.scrollY;
      setScrollProgress(constrain(currentScroll / maxScroll, 0, 1));
    }
    window.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    const interval = setInterval(update, 100);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      clearInterval(interval);
    };
  }, []);
  // Camera position and rotation from config
  const cameraPosition = [0, 0, 400];
  // Calculate normalized scroll progress for growth
  const growthRange = config.growthEnd - config.growthStart;
  const normalizedScrollProgress = constrain(
    map(scrollProgress * 100, config.growthStart, config.growthEnd, 0, 1),
    0,
    1
  );
  const currentDepth = Math.floor(map(normalizedScrollProgress, 0, 1, config.startDepth, config.maxDepth));
  // Tree position
  const xPos = map(config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
  const yPos = map(config.yPosition, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
  const zPos = config.zPosition || 0;
  // Zoom
  const zoomFactor = map(scrollProgress, 0, 1, 1.0, config.maxZoom);
  return (
    <Canvas style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: -1, pointerEvents: 'none', background: '#fff' }} camera={{ position: [0, 0, 800], fov: 60 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[1, 1, 2]} intensity={1} />
      <group position={[xPos, yPos, zPos]} scale={[zoomFactor, zoomFactor, zoomFactor]}>
        <BoxcurveTree config={config} scrollProgress={scrollProgress} depth={0} size={config.startingSize} position={[0, 0, 0]} />
      </group>
    </Canvas>
  );
}

window.initializeR3fSketch = function() {
  // Remove any existing canvas
  const canvases = document.querySelectorAll('canvas');
  canvases.forEach(canvas => canvas.remove());
  // Remove any previous R3F root
  const oldRoot = document.getElementById('r3f-root');
  if (oldRoot) oldRoot.remove();
  // Create a new root div
  const rootDiv = document.createElement('div');
  rootDiv.id = 'r3f-root';
  document.body.appendChild(rootDiv);
  // Mount the R3F scene
  const root = createRoot(rootDiv);
  root.render(<R3FScene />);
  // Store the root instance for proper cleanup
  window.__r3fInstance = root;
  console.log('R3F (React Three Fiber) tree sketch initialized');
}; 