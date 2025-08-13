import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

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

// Helper: Get color hex for a given depth (gradient, solid, etc)
function getColor(depth, scrollProgress, config) {
  let fillColor;
  switch(config.fillType) {
    case 'solid':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      break;
    case 'outline':
      fillColor = config.brandColor;
      break;
    case 'sidewalls':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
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
      break;
  }
  return (fillColor[0] << 16) | (fillColor[1] << 8) | fillColor[2];
}

// These are set inside initializeR3fSketch and captured by closures
let treeRoot;

function getCurrentDepth(scrollProgress, config) {
  const normalizedScroll = constrain(
    map(scrollProgress * 100, config.growthStart, config.growthEnd, 0, 1),
    0, 1
  );
  return Math.floor(map(normalizedScroll, 0, 1, config.startDepth, config.maxDepth));
}

// Draw a cube following the threeSketch/p5Sketch approach and add to treeRoot
function drawCube(p1, p2, depth, scrollProgress, config) {
  // Calculate the other two points of the square (following p5Sketch logic)
  const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
  const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
  
  const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
  const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
  
  // Get style based on settings
  const style = getStyle(depth, scrollProgress, config);
  
  // Calculate actual depth based on settings
  let actualDepth = config.pixelDepth;
  
  // Vary depth by level if enabled
  if (config.depthByLevel) {
    actualDepth = config.pixelDepth * Math.pow(config.scaleFactor, depth);
  }
  
  // Calculate dimensions
  const width = Math.sqrt(p1_to_p2[0] * p1_to_p2[0] + p1_to_p2[1] * p1_to_p2[1]);
  const height = width; // Square
  
  // Build a group positioned at the centroid so rotation is around the center
  const centerX = (p1[0] + p2[0] + p3[0] + p4[0]) / 4;
  const centerY = (p1[1] + p2[1] + p3[1] + p4[1]) / 4;
  const angleZ = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
  const cubeGroup = new THREE.Group();
  cubeGroup.position.set(centerX, centerY, 0);
  cubeGroup.rotation.z = angleZ;

  const colorHex = getColor(depth, scrollProgress, config);

  if (config.fillType === 'outline') {
    const geo = new THREE.BoxGeometry(width, height, actualDepth);
    const edges = new THREE.EdgesGeometry(geo);
    const lsGeo = new LineSegmentsGeometry().fromEdgesGeometry(edges);
    const mat = new LineMaterial({
      color: colorHex,
      linewidth: config.strokeWeight,
      worldUnits: true
    });
    mat.resolution.set(window.innerWidth, window.innerHeight);
    const lines = new LineSegments2(lsGeo, mat);
    lines.position.set(0, 0, -actualDepth / 2);
    cubeGroup.add(lines);
  } else {
    const geo = new THREE.BoxGeometry(width, height, actualDepth);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, -actualDepth / 2);
    cubeGroup.add(mesh);
  }

  // Add to the current tree group
  treeRoot.add(cubeGroup);
  
  // Return the top edge points for next level (match threeSketch: [p3, p4])
  return [p3, p4];
}

// Compute the two child coordinate sets for next branches (mirror threeSketch)
function drawTriangle(p1, p2, scrollProgress, config) {
  const angle = config.branchAngle;
  const a1 = Math.PI * ((90 - angle) / 180);
  const a2 = Math.PI * (angle / 180);
  const a3 = Math.PI - a1 - a2;
  const vx = p2[0] - p1[0];
  const vy = p2[1] - p1[1];
  const len12 = Math.hypot(vx, vy);
  const len13 = len12 * Math.sin(a2) / Math.sin(a3);
  const eq1 = p1[0] * vx + p1[1] * vy + len13 * len12 * Math.cos(a1);
  const eq2 = p2[1] * vx - p2[0] * vy + len13 * len12 * Math.sin(a1);
  const factor = 1 / (len12 * len12);
  const x3 = factor * (vx * eq1 - vy * eq2);
  const y3 = factor * (vy * eq1 + vx * eq2);
  const p3 = [x3, y3];
  return [[p3, p1], [p2, p3]];
}

// Recursively generate the tree (align with threeSketch)
function generateTree(coordSet, depth, maxDepth, scrollProgress, config) {
  if (depth >= maxDepth) return;
  
  const [p1, p2] = coordSet;
  
  // Draw the cube for this branch
  const cubeCoordSet = drawCube(p1, p2, depth, scrollProgress, config);
  
  // Calculate next squares
  const size = Math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2);
  const nextSize = size * config.scaleFactor;
  
  // Draw the triangle for branch connection
  const triangleCoordSets = drawTriangle(cubeCoordSet[0], cubeCoordSet[1], scrollProgress, config);
  
  // Continue with recursion for next branches
  triangleCoordSets.forEach(nextSet => {
    generateTree(nextSet, depth + 1, maxDepth, scrollProgress, config);
  });
}

// This function has been replaced with direct Three.js implementation

window.initializeR3fSketch = function() {
  // Establish a baseline orientation unique to r3f so controls read as 0
  if (window.config.renderEngine === 'r3f') {
    window.r3fBaseline = {
      rotationX: 180, // flip to match requested orientation
      rotationY: 0,
      rotationZ: 0,
      xPosition: 0,
      yPosition: 0,
      zPosition: 0
    };
    Object.assign(window.config, {
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0
    });
    if (window.controlPanel) {
      window.controlPanel.updateControlsFromConfig();
      window.controlPanel.needsUpdate = true;
    }
  }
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
  
  // Create a renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0xffffff, 1);
  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.top = '0';
  renderer.domElement.style.left = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.zIndex = '-1';
  renderer.domElement.style.pointerEvents = 'none';
  rootDiv.appendChild(renderer.domElement);
  
  // Create a scene
  const scene = new THREE.Scene();
  
  // Create a camera and fit distance similar to threeSketch
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
  const maxTreeSize = window.config.startingSize * Math.pow(window.config.scaleFactor, window.config.maxDepth) * 2 + 200;
  const fov = camera.fov * (Math.PI / 180);
  const fitHeightDistance = maxTreeSize / (2 * Math.tan(fov / 2));
  const fitWidthDistance = maxTreeSize / (2 * Math.tan(fov / 2) * camera.aspect);
  const distance = Math.max(fitHeightDistance, fitWidthDistance);
  camera.position.set(0, 0, distance * 1.2);
  
  // Add lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(1, 1, 2);
  scene.add(directionalLight);
  
  // Animation loop
  let animationFrameId;
  let scrollProgress = 0;
  let zoomFactor = 1.0;
  let treeGroupContainer = null;
  
  function animate(time) {
    animationFrameId = requestAnimationFrame(animate);
    
    // Get current window scroll position
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;
    scrollProgress = constrain(currentScroll / maxScroll, 0, 1);
    
    // Remove previous tree group if present
    if (treeGroupContainer) {
      scene.remove(treeGroupContainer);
      treeGroupContainer.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      treeGroupContainer = null;
    }
    
    // Get current config
    const config = window.config;
    
    // Calculate normalized scroll progress for growth
    const growthRange = config.growthEnd - config.growthStart;
    const normalizedScrollProgress = constrain(
      map(scrollProgress * 100, config.growthStart, config.growthEnd, 0, 1),
      0,
      1
    );
    
    // Tree position
    const xPos = map(config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const yPos = map(config.yPosition, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    const zPos = config.zPosition || 0;
    
    // Zoom
    const zoomFactor = map(scrollProgress, 0, 1, 1.0, config.maxZoom);
    
    // Create tree group
    treeGroupContainer = new THREE.Group();
    treeGroupContainer.position.set(xPos, yPos, zPos);
    treeGroupContainer.scale.set(zoomFactor, zoomFactor, zoomFactor);
    scene.add(treeGroupContainer);
    
    // Update intermediate colors when needed
    if (!config.intermediateColors) {
      config.intermediateColors = [
        config.baseColor,
        [80, 30, 80],  // Purple
        [120, 40, 70], // Maroon
        [180, 60, 60], // Dark Red
        config.brandColor
      ];
    }
    
    // Calculate current depth based on scroll progress (reuse existing normalizedScrollProgress)
    const currentDepth = getCurrentDepth(scrollProgress, config);
    
    // Seed points for initial square (flip y to match p5/threeSketch orientation)
    const size = config.startingSize;
    const p1 = [-size / 2, size / 2];
    const p2 = [ size / 2, size / 2];
    
    // Prepare a fresh root group for this frame's tree
    treeRoot = new THREE.Group();
    treeGroupContainer.add(treeRoot);
    
    // Generate tree using proper Pythagoras geometry
    generateTree([p1, p2], 0, currentDepth, scrollProgress, config);

    // Auto-rotation logic (like threeSketch)
    if (window.config.autoRotate) {
      window.config.rotationY += window.config.rotationSpeed * 15 * (1/60);
      window.config.rotationZ += window.config.rotationSpeed * 5 * (1/60);
      if (window.config.rotationY > 180) window.config.rotationY -= 360;
      if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
    }

    // Apply rotations: baseline + user config
    const rotXDeg = (window.r3fBaseline?.rotationX || 0) + window.config.rotationX;
    const rotYDeg = (window.r3fBaseline?.rotationY || 0) + window.config.rotationY;
    const rotZDeg = (window.r3fBaseline?.rotationZ || 0) + window.config.rotationZ;
    treeRoot.rotation.x = THREE.MathUtils.degToRad(rotXDeg);
    treeRoot.rotation.y = THREE.MathUtils.degToRad(rotYDeg);
    treeRoot.rotation.z = THREE.MathUtils.degToRad(rotZDeg);
    
    // Render
    renderer.render(scene, camera);
  }
  
  animate(0);
  
  // Store the animation frame ID for cleanup
  window.__r3fAnimationFrameId = animationFrameId;
  
  // Store references for cleanup
  window.__r3fRenderer = renderer;
  window.__r3fScene = scene;
  
  // Handle window resize
  const resizeHandler = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', resizeHandler);
  
  // Store the resize handler for cleanup
  window.__r3fResizeHandler = resizeHandler;
  
  console.log('R3F-like tree sketch initialized (using Three.js directly)');
}; 