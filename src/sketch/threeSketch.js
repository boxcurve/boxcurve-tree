import * as THREE from 'three';
import { lerp, constrain, map } from '../utils/helpers.js';

window.initializeThreeSketch = function() {
  // Remove any existing canvas
  const canvases = document.querySelectorAll('canvas');
  canvases.forEach(canvas => canvas.remove());

  // Remove any previous Three.js root
  const oldRoot = document.getElementById('three-root');
  if (oldRoot) oldRoot.remove();

  // Create a new root div
  const rootDiv = document.createElement('div');
  rootDiv.id = 'three-root';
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
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 400);

  // Lighting
  const light = new THREE.DirectionalLight(0xffffff, window.config.lightIntensity / 100);
  light.position.set(1, 1, 2);
  scene.add(light);
  if (window.config.enableLighting) {
    light.visible = true;
  } else {
    light.visible = false;
  }

  // Store tree root for easy replacement
  let treeRoot = null;

  // Helper: Convert [r,g,b] to hex
  function rgbToHex(rgb) {
    return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  }

  // Helper: Get color for a given depth (gradient, solid, etc)
  function getColor(depth, scrollProgress) {
    let fillColor;
    switch(window.config.fillType) {
      case 'solid':
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        break;
      case 'gradient':
      default:
        const colorIndex = constrain(map(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 0, window.config.intermediateColors.length - 1);
        const lowerIndex = Math.floor(colorIndex);
        const upperIndex = Math.ceil(colorIndex);
        const blendFactor = colorIndex - lowerIndex;
        if (lowerIndex === upperIndex) {
          fillColor = window.config.intermediateColors[lowerIndex];
        } else {
          fillColor = [
            lerp(window.config.intermediateColors[lowerIndex][0], window.config.intermediateColors[upperIndex][0], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][1], window.config.intermediateColors[upperIndex][1], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][2], window.config.intermediateColors[upperIndex][2], blendFactor)
          ];
        }
        break;
    }
    return rgbToHex(fillColor);
  }

  // Recursive function to build the tree as a hierarchy of groups/meshes
  function buildTree(x, y, z, size, depth, maxDepth, group, scrollProgress) {
    if (depth > maxDepth) return;
    // Create cube geometry
    const geometry = new THREE.BoxGeometry(size, size, getPixelDepth(depth));
    const color = getColor(depth, scrollProgress);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z - getPixelDepth(depth)/2);
    group.add(mesh);

    // Calculate next size
    const nextSize = size * window.config.scaleFactor;
    // Calculate branch angle
    const angle = window.config.branchAngle;
    const rad = angle * Math.PI / 180;
    // Calculate offset for next cubes
    const dx = (size/2 + nextSize/2) * Math.cos(rad);
    const dy = (size/2 + nextSize/2) * Math.sin(rad);

    if (depth < maxDepth) {
      // Left branch
      const leftGroup = new THREE.Group();
      leftGroup.position.set(-dx, -dy, 0);
      leftGroup.rotation.z = rad;
      buildTree(0, 0, 0, nextSize, depth + 1, maxDepth, leftGroup, scrollProgress);
      mesh.add(leftGroup);
      // Right branch
      const rightGroup = new THREE.Group();
      rightGroup.position.set(dx, -dy, 0);
      rightGroup.rotation.z = -rad;
      buildTree(0, 0, 0, nextSize, depth + 1, maxDepth, rightGroup, scrollProgress);
      mesh.add(rightGroup);
    }
  }

  // Helper: Get pixel depth for a given level
  function getPixelDepth(depth) {
    let d = window.config.pixelDepth;
    if (window.config.depthByLevel) {
      d = window.config.pixelDepth * (1.0 - (depth / window.config.maxDepth) * 0.5);
    }
    return d;
  }

  // Helper: Remove old tree from scene
  function clearTree() {
    if (treeRoot) {
      scene.remove(treeRoot);
      treeRoot.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      treeRoot = null;
    }
  }

  // Build and add the tree to the scene
  function updateTree(scrollProgress) {
    clearTree();
    treeRoot = new THREE.Group();
    // Center the tree
    const x = map(window.config.xPosition, 0, 100, -window.innerWidth/2, window.innerWidth/2);
    const y = map(window.config.yPosition, 0, 100, -window.innerHeight/2, window.innerHeight/2);
    const z = window.config.zPosition;
    buildTree(0, 0, 0, window.config.startingSize, 0, getCurrentDepth(scrollProgress), treeRoot, scrollProgress);
    treeRoot.position.set(x, y, z);
    scene.add(treeRoot);
  }

  // Helper: Get current tree depth based on scroll/growth
  function getCurrentDepth(scrollProgress) {
    const growthRange = window.config.growthEnd - window.config.growthStart;
    const normalizedScroll = constrain(
      map(scrollProgress * 100, window.config.growthStart, window.config.growthEnd, 0, 1),
      0, 1
    );
    return Math.floor(map(normalizedScroll, 0, 1, window.config.startDepth, window.config.maxDepth));
  }

  // Animation state
  let lastTime = performance.now();
  let zoomFactor = 1.0;
  let targetZoom = 1.0;

  // Animation loop
  function animate() {
    const now = performance.now();
    const deltaTime = (now - lastTime) / 1000;
    lastTime = now;

    // Scroll progress
    const scrollProgress = constrain(window.scrollY / (document.body.scrollHeight - window.innerHeight), 0, 1);
    targetZoom = map(scrollProgress, 0, 1, 1.0, window.config.maxZoom);
    zoomFactor += (targetZoom - zoomFactor) * window.config.zoomSpeed;
    if (scrollProgress < 0.01) {
      zoomFactor = lerp(zoomFactor, 1.0, 0.1);
      if (Math.abs(zoomFactor - 1.0) < 0.01) zoomFactor = 1.0;
    }

    // Animate auto-rotation
    if (window.config.autoRotate) {
      window.config.rotationY += window.config.rotationSpeed * deltaTime * 15;
      window.config.rotationZ += window.config.rotationSpeed * deltaTime * 5;
      if (window.config.rotationY > 180) window.config.rotationY -= 360;
      if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
    }

    // Animate auto-move
    if (window.config.autoMove) {
      window.config.movePhase += window.config.moveSpeed * deltaTime;
      if (window.config.movePhase > Math.PI * 2) window.config.movePhase -= Math.PI * 2;
      const xRange = 30;
      const yRange = 8;
      const zRange = 100;
      const newX = 50 + xRange * Math.sin(window.config.movePhase);
      const newY = 50 + yRange * Math.cos(window.config.movePhase * 0.3);
      const newZ = zRange * Math.sin(window.config.movePhase * 0.5);
      window.config.xPosition = lerp(window.config.xPosition, newX, 0.1);
      window.config.yPosition = lerp(window.config.yPosition, newY, 0.05);
      window.config.zPosition = lerp(window.config.zPosition, newZ, 0.1);
    }

    // Animate auto-angle
    if (window.config.autoAngle) {
      window.config.anglePhase += window.config.angleSpeed * deltaTime;
      if (window.config.anglePhase > Math.PI * 2) window.config.anglePhase -= Math.PI * 2;
      const minAngle = 15;
      const maxAngle = 75;
      const range = maxAngle - minAngle;
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(window.config.anglePhase));
      window.config.branchAngle = newAngle;
    }

    // Animate auto-depth
    if (window.config.autoDepth) {
      window.config.depthPhase += 0.2 * deltaTime;
      if (window.config.depthPhase > Math.PI * 2) window.config.depthPhase -= Math.PI * 2;
      const minDepth = 5;
      const maxDepth = 25;
      const rangeDepth = maxDepth - minDepth;
      const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(window.config.depthPhase));
      window.config.pixelDepth = newDepth;
    }

    // Rebuild tree if config changed or on first frame
    if (!treeRoot || window.controlPanel.isUpdateNeeded()) {
      updateTree(scrollProgress);
      window.controlPanel.resetUpdateFlag();
    }

    // Apply rotation and zoom
    if (treeRoot) {
      treeRoot.rotation.x = THREE.MathUtils.degToRad(window.config.rotationX);
      treeRoot.rotation.y = THREE.MathUtils.degToRad(window.config.rotationY);
      treeRoot.rotation.z = THREE.MathUtils.degToRad(window.config.rotationZ);
      treeRoot.scale.set(zoomFactor, zoomFactor, zoomFactor);
    }

    renderer.render(scene, camera);
    window.__threeAnimationFrameId = requestAnimationFrame(animate);
  }
  animate();

  // Store references for cleanup
  window.__threeRenderer = renderer;
  window.__threeScene = scene;

  // Handle window resize
  const resizeHandler = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (treeRoot) updateTree(0); // Rebuild tree on resize
  };
  window.addEventListener('resize', resizeHandler);
  window.__threeResizeHandler = resizeHandler;

  // Listen for scroll to trigger update
  window.addEventListener('scroll', () => {
    if (treeRoot) updateTree(constrain(window.scrollY / (document.body.scrollHeight - window.innerHeight), 0, 1));
  });

  // Listen for color changes
  window.addEventListener('colorChanged', () => {
    if (treeRoot) updateTree(0);
  });

  console.log('Three.js Boxcurve Tree initialized');
}; 