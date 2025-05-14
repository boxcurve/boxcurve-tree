import * as THREE from 'three';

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

function createBoxcurveTree(scene, config, scrollProgress, depth, size, position) {
  // Recursive tree rendering
  if (depth >= config.maxDepth) return;
  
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
  let color = style.fill ? new THREE.Color(
    style.fill[0] * shadeFactor / 255,
    style.fill[1] * shadeFactor / 255, 
    style.fill[2] * shadeFactor / 255
  ) : new THREE.Color(1, 1, 1);
  
  // Geometry
  const half = size / 2;
  const geometry = new THREE.PlaneGeometry(size, size);
  const material = new THREE.MeshStandardMaterial({ 
    color: color,
    side: THREE.DoubleSide
  });
  
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  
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
  
  // Recursively create branches
  createBoxcurveTree(scene, config, scrollProgress, depth + 1, nextSize, leftBranch);
  createBoxcurveTree(scene, config, scrollProgress, depth + 1, nextSize, rightBranch);
}

// This function has been replaced with direct Three.js implementation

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
  
  // Create a camera
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
  camera.position.set(0, 0, 800);
  
  // Add lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(1, 1, 2);
  scene.add(directionalLight);
  
  // Animation loop
  let animationFrameId;
  let lastTime = 0;
  let scrollProgress = 0;
  
  function animate(time) {
    animationFrameId = requestAnimationFrame(animate);
    
    // Get current window scroll position
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;
    scrollProgress = constrain(currentScroll / maxScroll, 0, 1);
    
    // Clear scene for redraw
    while(scene.children.length > 0) {
      const obj = scene.children[0];
      scene.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    }
    
    // Add lights back
    scene.add(ambientLight);
    scene.add(directionalLight);
    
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
    const treeGroup = new THREE.Group();
    treeGroup.position.set(xPos, yPos, zPos);
    treeGroup.scale.set(zoomFactor, zoomFactor, zoomFactor);
    scene.add(treeGroup);
    
    // Create tree
    createBoxcurveTree(scene, config, scrollProgress, 0, config.startingSize, [0, 0, 0]);
    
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