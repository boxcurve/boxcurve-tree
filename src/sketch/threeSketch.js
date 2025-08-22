import * as THREE from 'three';
import { lerp, constrain, map } from '../utils/helpers.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

window.initializeThreeSketch = function() {
  // Override default config values for Three.js to match desired zero/orientation
  if (window.config.renderEngine === '3js') {
    // Define baseline orientation and position (screenshot defaults)
    window.threeBaseline = {
      rotationX: 0,
      rotationY: -180,
      rotationZ: -180,
      xPosition: 49,
      yPosition: 41,
      zPosition: -100
    };
    // Zero out config so control panel shows 0 at baseline
    Object.assign(window.config, {
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      autoRotate: false,
      autoMove: false,
      autoAngle: false,
      xPosition: 0,
      yPosition: 0,
      zPosition: 0
    });
    if (window.controlPanel) {
      window.controlPanel.updateControlsFromConfig();
      window.controlPanel.needsUpdate = true;
    }
  }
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
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
  // Estimate the maximum size of the tree (overestimate for safety)
  const maxTreeSize = window.config.startingSize * Math.pow(window.config.scaleFactor, window.config.maxDepth) * 2 + 200;
  // Calculate the required camera distance so the whole tree fits in the view
  const fov = camera.fov * (Math.PI / 180);
  const fitHeightDistance = maxTreeSize / (2 * Math.tan(fov / 2));
  const fitWidthDistance = maxTreeSize / (2 * Math.tan(fov / 2) * camera.aspect);
  const distance = Math.max(fitHeightDistance, fitWidthDistance);
  camera.position.set(0, 0, distance * 1.2);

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

  // Update intermediate colors when base or brand color changes
  function updateIntermediateColors() {
    window.config.intermediateColors = [
      window.config.baseColor,
      [80, 30, 80],  // Purple
      [120, 40, 70], // Maroon
      [180, 60, 60], // Dark Red
      window.config.brandColor
    ];
  }

  // Helper: Convert [r,g,b] to hex
  function rgbToHex(rgb) {
    return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  }

  // Helper: Get color hex for a given depth (gradient, solid, etc)
  function getColor(depth, scrollProgress) {
    let fillColor;
    switch(window.config.fillType) {
      case 'outline':
        fillColor = window.config.brandColor;
        break;
      case 'solid':
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        break;
      case 'outline':
        // For outline, use baseColor for all depths to ensure consistency
        fillColor = window.config.baseColor;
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

  // Pythagoras tree implementation (port from p5Sketch)
  // Remove old tree and dispose resources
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

  // Compute current maximum depth based on scroll progress
  function getCurrentDepth(scrollProgress) {
    const normalizedScroll = constrain(
      map(scrollProgress * 100, window.config.growthStart, window.config.growthEnd, 0, 1),
      0, 1
    );
    return Math.floor(map(normalizedScroll, 0, 1, window.config.startDepth, window.config.maxDepth));
  }

  // Draw a single cube at p1->p2 base, return the top two points p3,p4 for recursion (p5 port)
  function drawCube(p1, p2, depth, scrollProgress) {
    // Calculate p3,p4 as in p5 sketch
    const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
    const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
    const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
    const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
    // Calculate cube depth (thickness)
    let d = window.config.pixelDepth;
    if (window.config.depthByLevel) {
      d *= (1.0 - (depth / window.config.maxDepth) * 0.5);
    }
    // Compute size and orientation
    const size = Math.hypot(p1_to_p2[0], p1_to_p2[1]);
    const vx = p2[0] - p1[0];
    const vy = p2[1] - p1[1];
    const angleZ = Math.atan2(vy, vx);
    // Compute centroid for positioning
    const cx = (p1[0] + p2[0] + p3[0] + p4[0]) / 4;
    const cy = (p1[1] + p2[1] + p3[1] + p4[1]) / 4;
    const colorHex = getColor(depth, scrollProgress);
    // Create a group to handle rotation around centroid
    const cubeGroup = new THREE.Group();
    cubeGroup.position.set(cx, cy, 0);
    cubeGroup.rotation.z = angleZ;
    // Build geometry
    if (window.config.fillType === 'outline') {
      const geo = new THREE.BoxGeometry(size, size, d);
      const edges = new THREE.EdgesGeometry(geo);
      const lsGeo = new LineSegmentsGeometry().fromEdgesGeometry(edges);
      const mat = new LineMaterial({
        color: colorHex,
        linewidth: window.config.strokeWeight,
        worldUnits: true
      });
      mat.resolution.set(window.innerWidth, window.innerHeight);
      const lines = new LineSegments2(lsGeo, mat);
      lines.position.set(0, 0, -d / 2);
      cubeGroup.add(lines);
    } else {
      const geo = new THREE.BoxGeometry(size, size, d);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, -d / 2);
      cubeGroup.add(mesh);
    }
    // Add to tree root and count
    treeRoot.add(cubeGroup);
    cubesDrawn++;
    return [p3, p4];
  }

  // Compute the two child coordinate sets for next branches using Pythagoras geometry
  function drawTriangle(p1, p2, scrollProgress) {
    const angle = window.config.branchAngle;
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

  // Recursively generate the tree
  function generateTree(coordSet, depth, maxDepth, scrollProgress) {
    if (depth >= maxDepth) return;
    const [p1, p2] = coordSet;
    const topPoints = drawCube(p1, p2, depth, scrollProgress);
    const triangles = drawTriangle(topPoints[0], topPoints[1], scrollProgress);
    triangles.forEach(nextSet => {
      generateTree(nextSet, depth + 1, maxDepth, scrollProgress);
    });
  }

  // Build and add the tree to the scene
  function updateTree(scrollProgress) {
    // Reset cube count each rebuild
    cubesDrawn = 0;
    clearTree();
    treeRoot = new THREE.Group();
    // Apply baseline offsets + config
    const actualXPercent = (window.threeBaseline?.xPosition || 0) + window.config.xPosition;
    const actualYPercent = (window.threeBaseline?.yPosition || 0) + window.config.yPosition;
    const actualZ = (window.threeBaseline?.zPosition || 0) + window.config.zPosition;
    const x = map(actualXPercent, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const y = map(actualYPercent, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    treeRoot.position.set(x, y, actualZ);
    // Seed points for initial square (flip y to match p5's coordinate orientation)
    const size = window.config.startingSize;
    const p1 = [-size / 2, size / 2];
    const p2 = [ size / 2, size / 2];
    const maxDepth = getCurrentDepth(scrollProgress);
    generateTree([p1, p2], 0, maxDepth, scrollProgress);
    scene.add(treeRoot);
  }

  // Animation state and metrics tracking
  let lastTime = performance.now();
  let zoomFactor = 1.0;
  let targetZoom = 1.0;
  let cubesDrawn = 0;
  let renderTime = 0;
  let prevAutoMove = window.config.autoMove;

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

    // Animate auto-movement
    if (window.config.autoMove && window.config.moveSpeed > 0) {
      // Continuously increment the move phase for smooth animation
      window.config.movePhase += window.config.moveSpeed * deltaTime;
      
      // Keep phase within 0 to 2π to prevent overflow
      if (window.config.movePhase > Math.PI * 2) {
        window.config.movePhase -= Math.PI * 2;
      }
      
      // Reduced movement ranges for more subtle animation
      const xRange = 8;   // Reduced from 30 to 8
      const yRange = 3;   // Reduced from 8 to 3  
      const zRange = 25;  // Reduced from 100 to 25
      const newX = 0 + xRange * Math.sin(window.config.movePhase);
      const newY = 0 + yRange * Math.cos(window.config.movePhase * 0.3);
      const newZ = 0 + zRange * Math.sin(window.config.movePhase * 0.5);
      window.config.xPosition = newX;
      window.config.yPosition = newY;
      window.config.zPosition = newZ;
    }
    prevAutoMove = window.config.autoMove;

    // Animate auto-angle
    if (window.config.autoAngle) {
      window.config.anglePhase += window.config.angleSpeed * deltaTime;
      if (window.config.anglePhase > Math.PI * 2) window.config.anglePhase -= Math.PI * 2;
      const minAngle = window.config.branchAngleMin;
      const maxAngle = window.config.branchAngleMax;
      const range = maxAngle - minAngle;
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(window.config.anglePhase));
      window.config.branchAngle = newAngle;
      // Update control panel UI to reflect oscillation
      const branchAngleInput = document.getElementById('branchAngle');
      const branchAngleValue = document.getElementById('branchAngleValue');
      if (branchAngleInput) branchAngleInput.value = Math.round(window.config.branchAngle);
      if (branchAngleValue) branchAngleValue.textContent = Math.round(window.config.branchAngle) + '°';
      // Force tree update/redraw
      if (window.controlPanel) window.controlPanel.needsUpdate = true;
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
      // Baseline + config for rotations
      const rotXDeg = (window.threeBaseline?.rotationX || 0) + window.config.rotationX;
      const rotYDeg = (window.threeBaseline?.rotationY || 0) + window.config.rotationY;
      const rotZDeg = (window.threeBaseline?.rotationZ || 0) + window.config.rotationZ;
      treeRoot.rotation.x = THREE.MathUtils.degToRad(rotXDeg);
      treeRoot.rotation.y = THREE.MathUtils.degToRad(rotYDeg);
      treeRoot.rotation.z = THREE.MathUtils.degToRad(rotZDeg);
      treeRoot.scale.set(zoomFactor, zoomFactor, zoomFactor);
    }

    // Render and measure time
    const startRender = performance.now();
    renderer.render(scene, camera);
    renderTime = performance.now() - startRender;
    // Update control panel metrics for three.js
    updateMetricsThree(scrollProgress);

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
    updateIntermediateColors();
    if (treeRoot) updateTree(0);
  });

  console.log('Three.js Boxcurve Tree initialized');

  // Update the #metrics panel with three.js debug info
  function updateMetricsThree(scrollProgress) {
    const metricsElem = document.getElementById('metrics');
    if (!metricsElem) return;
    const currentDepth = getCurrentDepth(scrollProgress);
    metricsElem.innerHTML = `
      <h4>Debug Information (3JS)</h4>
      Current Depth: ${currentDepth}/${window.config.maxDepth}<br>
      Cubes Drawn: ${cubesDrawn}<br>
      Render Time: ${renderTime.toFixed(2)}ms<br>
      Zoom Factor: ${zoomFactor.toFixed(2)}x<br>
      Scroll Progress: ${(scrollProgress * 100).toFixed(1)}%<br>
      Growth: ${window.config.growthStart}% to ${window.config.growthEnd}%<br>
      Branch Angle: ${Math.round(window.config.branchAngle)}° (Auto: ${window.config.autoAngle ? 'On' : 'Off'})<br>
      Position: X:${Math.round(window.config.xPosition)}%, Y:${Math.round(window.config.yPosition)}%, Z:${Math.round(window.config.zPosition)} (Auto: ${window.config.autoMove ? 'On' : 'Off'})<br>
      Rotation: X:${Math.round(window.config.rotationX)}°, Y:${Math.round(window.config.rotationY)}°, Z:${Math.round(window.config.rotationZ)}° (Auto: ${window.config.autoRotate ? 'On' : 'Off'})<br>
      Pixel Depth: ${Math.round(window.config.pixelDepth)} (Auto: ${window.config.autoDepth ? 'On' : 'Off'})<br>
      Light Angle: X:${Math.round(window.config.lightAngleX)}°, Y:${Math.round(window.config.lightAngleY)}° (Intensity: ${window.config.lightIntensity}%)
    `;
  }
}; 