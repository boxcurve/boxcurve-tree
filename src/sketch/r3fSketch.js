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

// Three.js Fractal Tree implementation
class FractalTreeThree {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.treeGroup = null;
    this.ambientLight = null;
    this.directionalLight = null;
    this.currentDepth = 2;
    this.cubesDrawn = 0;
    this.lastTime = performance.now();
    this.prevAutoMove = false;
    this.zoomFactor = 1.0;
    this.targetZoom = 1.0;
    this.renderTime = 0;
  }

  init(container) {
    // Create scene
    this.scene = new THREE.Scene();
    
    // Create camera
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
    this.camera.position.set(0, 0, 800);
    
    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);
    
    // Create lights
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.ambientLight);
    
    this.directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    this.directionalLight.position.set(1, 1, 2);
    this.scene.add(this.directionalLight);
    
    // Create main tree group
    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);
    
    // Handle resize
    window.addEventListener('resize', () => this.onResize());
    
    // Start animation loop
    this.animate();
    
    // Initial tree build
    this.updateTree();
  }

  // Helper: Convert [r,g,b] to hex
  rgbToHex(rgb) {
    return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  }

  // Helper: Get color hex for a given depth (gradient, solid, etc)
  getColor(depth, scrollProgress) {
    let fillColor;
    switch(window.config.fillType) {
      case 'outline':
        fillColor = window.config.brandColor;
        break;
      case 'solid':
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        break;
      case 'gradient':
      default:
        const colorIndex = constrain(
          map(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 
          0, 
          window.config.intermediateColors.length - 1
        );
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
    return this.rgbToHex(fillColor);
  }

  // Compute current maximum depth based on scroll progress
  getCurrentDepth(scrollProgress) {
    const normalizedScroll = constrain(
      map(scrollProgress * 100, window.config.growthStart, window.config.growthEnd, 0, 1),
      0, 1
    );
    return Math.floor(map(normalizedScroll, 0, 1, window.config.startDepth, window.config.maxDepth));
  }

  // Draw a single cube at p1->p2 base, return the top two points p3,p4 for recursion (Pythagoras tree geometry)
  drawCube(p1, p2, depth, scrollProgress) {
    // Calculate p3,p4 as in correct implementation
    const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
    const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
    const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
    const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
    
    // Calculate cube depth (thickness)
    let d = window.config.pixelDepth;
    if (d === undefined || d === null) {
      d = 20; // Default only when actually undefined
    }
    if (window.config.depthByLevel) {
      d *= (1.0 - (depth / window.config.maxDepth) * 0.5);
    }
    
    // Ensure minimum geometry size for Three.js (use very small value instead of 0)
    if (d <= 0) {
      d = 0.01; // Extremely thin but visible
    }
    
    // Compute size and orientation
    const size = Math.hypot(p1_to_p2[0], p1_to_p2[1]);
    const vx = p2[0] - p1[0];
    const vy = p2[1] - p1[1];
    const angleZ = Math.atan2(vy, vx);
    
    // Compute centroid for positioning
    const cx = (p1[0] + p2[0] + p3[0] + p4[0]) / 4;
    const cy = (p1[1] + p2[1] + p3[1] + p4[1]) / 4;
    const colorHex = this.getColor(depth, scrollProgress);
    
    // Create a group to handle rotation around centroid
    const cubeGroup = new THREE.Group();
    cubeGroup.position.set(cx, cy, 0);
    cubeGroup.rotation.z = angleZ;
    
    // Build geometry
    if (window.config.fillType === 'outline') {
      const geo = new THREE.BoxGeometry(size, size, d);
      const edges = new THREE.EdgesGeometry(geo);
      const mat = new THREE.LineBasicMaterial({ color: colorHex });
      const lines = new THREE.LineSegments(edges, mat);
      lines.position.set(0, 0, -d / 2);
      cubeGroup.add(lines);
    } else {
      const geo = new THREE.BoxGeometry(size, size, d);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, -d / 2);
      cubeGroup.add(mesh);
    }
    
    // Add to tree root and count
    this.treeGroup.add(cubeGroup);
    this.cubesDrawn++;
    return [p3, p4];
  }

  // Compute the two child coordinate sets for next branches using Pythagoras geometry
  drawTriangle(p1, p2, scrollProgress) {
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
  generateTree(coordSet, depth, maxDepth, scrollProgress) {
    if (depth >= maxDepth) return;
    const [p1, p2] = coordSet;
    const topPoints = this.drawCube(p1, p2, depth, scrollProgress);
    const triangles = this.drawTriangle(topPoints[0], topPoints[1], scrollProgress);
    triangles.forEach(nextSet => {
      this.generateTree(nextSet, depth + 1, maxDepth, scrollProgress);
    });
  }

  // Clear tree and dispose resources
  clearTree() {
    if (this.treeGroup) {
      while (this.treeGroup.children.length > 0) {
        const child = this.treeGroup.children[0];
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
        this.treeGroup.remove(child);
      }
    }
  }

  updateTree() {
    if (!window.config) return;
    
    // Calculate current depth based on scroll
    const scrollY = window.scrollY;
    const maxScroll = Math.max(document.body.scrollHeight - window.innerHeight, 1);
    const scrollProgress = constrain(scrollY / maxScroll, 0, 1);
    
    const newDepth = this.getCurrentDepth(scrollProgress);
    
    // Rebuild tree if config changed, depth changed, or on first frame
    if (newDepth !== this.currentDepth || !this.treeGroup.children.length || (window.controlPanel && window.controlPanel.isUpdateNeeded())) {
      this.currentDepth = newDepth;
      
      // Reset cube count each rebuild
      this.cubesDrawn = 0;
      this.clearTree();
      
      // Seed points for initial square (flip y to match coordinate orientation)
      const size = window.config.startingSize;
      const p1 = [-size / 2, size / 2];
      const p2 = [ size / 2, size / 2];
      
      this.generateTree([p1, p2], 0, this.currentDepth, scrollProgress);
      
      // Reset control panel update flag
      if (window.controlPanel) {
        window.controlPanel.resetUpdateFlag();
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    if (!window.config || !this.treeGroup) return;
    
    const now = performance.now();
    const deltaTime = (now - this.lastTime) / 1000;
    this.lastTime = now;
    
    const config = window.config;
    const scroll = window.scrollY;
    const maxScroll = Math.max(document.body.scrollHeight - window.innerHeight, 1);
    const scrollProgress = constrain(scroll / maxScroll, 0, 1);
    
    // Track render start time
    const renderStart = performance.now();
    
    // Animate auto-rotation
    if (config.autoRotate) {
      config.rotationY += config.rotationSpeed * deltaTime * 15;
      config.rotationZ += config.rotationSpeed * deltaTime * 5;
      if (config.rotationY > 180) config.rotationY -= 360;
      if (config.rotationZ > 180) config.rotationZ -= 360;
    }

    // Animate auto-move
    if (config.autoMove) {
      // Initialize movePhase if not set
      if (config.movePhase === undefined) {
        config.movePhase = 0;
      }
      // Update phase continuously
      config.movePhase += config.moveSpeed * deltaTime;
      if (config.movePhase > Math.PI * 2) config.movePhase -= Math.PI * 2;
      
      // Calculate target positions with larger, more varied ranges
      const xRange = 40;  // Increased range for more X movement
      const yRange = 20;  // Increased range for more Y movement  
      const zRange = 150; // Increased range for more Z movement
      
      // Use different frequencies and functions for more varied motion
      const targetX = 0 + xRange * Math.sin(config.movePhase * 1.3);           // Faster X oscillation
      const targetY = 0 + yRange * Math.cos(config.movePhase * 0.7);           // Different Y frequency
      const targetZ = 0 + zRange * Math.sin(config.movePhase * 0.4) * Math.cos(config.movePhase * 0.9); // Complex Z motion
      
      // Use faster lerp for more responsive movement
      const lerpFactor = Math.min(0.08 * (60 * deltaTime), 0.3);
      
      config.xPosition = lerp(config.xPosition, targetX, lerpFactor);
      config.yPosition = lerp(config.yPosition, targetY, lerpFactor);
      config.zPosition = lerp(config.zPosition, targetZ, lerpFactor);
    }

    // Detect auto-move toggle ON
    if (config.autoMove && !this.prevAutoMove) {
      // Initialize phase when auto-move starts
      if (config.movePhase === undefined) {
        config.movePhase = 0;
      }
    }
    this.prevAutoMove = config.autoMove;

    // Animate auto-angle
    if (config.autoAngle) {
      config.anglePhase += config.angleSpeed * deltaTime;
      if (config.anglePhase > Math.PI * 2) config.anglePhase -= Math.PI * 2;
      const minAngle = config.branchAngleMin;
      const maxAngle = config.branchAngleMax;
      const range = maxAngle - minAngle;
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(config.anglePhase));
      config.branchAngle = newAngle;
      // Update control panel UI to reflect oscillation
      const branchAngleInput = document.getElementById('branchAngle');
      const branchAngleValue = document.getElementById('branchAngleValue');
      if (branchAngleInput) branchAngleInput.value = Math.round(config.branchAngle);
      if (branchAngleValue) branchAngleValue.textContent = Math.round(config.branchAngle) + '°';
      // Force tree update/redraw
      if (window.controlPanel) window.controlPanel.needsUpdate = true;
    }

    // Animate auto-depth
    if (config.autoDepth) {
      config.depthPhase += 0.2 * deltaTime;
      if (config.depthPhase > Math.PI * 2) config.depthPhase -= Math.PI * 2;
      const minDepth = 5;
      const maxDepth = 25;
      const rangeDepth = maxDepth - minDepth;
      const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(config.depthPhase));
      config.pixelDepth = newDepth;
    }
    
    // Update tree depth
    this.updateTree();
    
    // Apply baseline offsets + config (same as Three.js implementation)
    const actualXPercent = (window.threeBaseline?.xPosition || 0) + config.xPosition;
    const actualYPercent = (window.threeBaseline?.yPosition || 0) + config.yPosition;
    const actualZ = (window.threeBaseline?.zPosition || 0) + config.zPosition;
    const x = map(actualXPercent, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const y = map(actualYPercent, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    
    // Scale based on scroll
    this.targetZoom = map(scrollProgress, 0, 1, 1, config.maxZoom);
    this.zoomFactor = this.targetZoom; // Direct assignment for now
    
    // Apply baseline + config for rotations (same as Three.js implementation)
    const rotXDeg = (window.threeBaseline?.rotationX || 0) + config.rotationX;
    const rotYDeg = (window.threeBaseline?.rotationY || 0) + config.rotationY;
    const rotZDeg = (window.threeBaseline?.rotationZ || 0) + config.rotationZ;
    
    // Apply transformations
    this.treeGroup.position.set(x, y, actualZ);
    this.treeGroup.scale.setScalar(this.zoomFactor);
    this.treeGroup.rotation.x = THREE.MathUtils.degToRad(rotXDeg);
    this.treeGroup.rotation.y = THREE.MathUtils.degToRad(rotYDeg);
    this.treeGroup.rotation.z = THREE.MathUtils.degToRad(rotZDeg);
    
    // Update lighting
    const lightIntensity = config.enableLighting ? (config.lightIntensity || 80) / 100 : 0;
    this.ambientLight.intensity = lightIntensity * 0.5;
    this.directionalLight.intensity = lightIntensity;
    
    this.renderer.render(this.scene, this.camera);
    
    // Track render time
    this.renderTime = performance.now() - renderStart;
    
    // Update debug metrics
    this.updateMetrics(scrollProgress);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
    window.removeEventListener('resize', () => this.onResize());
  }

  // Update the #metrics panel with debug info (same as Three.js implementation)
  updateMetrics(scrollProgress) {
    const metricsElem = document.getElementById('metrics');
    if (!metricsElem) return;
    const currentDepth = this.getCurrentDepth(scrollProgress);
    metricsElem.innerHTML = `
      <h4>Debug Information (R3F)</h4>
      Current Depth: ${currentDepth}/${window.config.maxDepth}<br>
      Cubes Drawn: ${this.cubesDrawn}<br>
      Render Time: ${this.renderTime.toFixed(2)}ms<br>
      Zoom Factor: ${this.zoomFactor.toFixed(2)}x<br>
      Scroll Progress: ${(scrollProgress * 100).toFixed(1)}%<br>
      Growth: ${window.config.growthStart}% to ${window.config.growthEnd}%<br>
      Branch Angle: ${Math.round(window.config.branchAngle)}° (Auto: ${window.config.autoAngle ? 'On' : 'Off'})<br>
      Position: X:${Math.round(window.config.xPosition)}%, Y:${Math.round(window.config.yPosition)}%, Z:${Math.round(window.config.zPosition)} (Auto: ${window.config.autoMove ? 'On' : 'Off'})<br>
      Rotation: X:${Math.round(window.config.rotationX)}°, Y:${Math.round(window.config.rotationY)}°, Z:${Math.round(window.config.rotationZ)}° (Auto: ${window.config.autoRotate ? 'On' : 'Off'})<br>
      Pixel Depth: ${Math.round(window.config.pixelDepth)} (Auto: ${window.config.autoDepth ? 'On' : 'Off'})<br>
      Light Angle: X:${Math.round(window.config.lightAngleX || 0)}°, Y:${Math.round(window.config.lightAngleY || 0)}° (Intensity: ${window.config.lightIntensity}%)
    `;
  }
}

// Initialize R3F sketch (now using Three.js)
window.initializeR3fSketch = function() {
  console.log('Initializing Three.js fractal tree...');
  
  // Override default config values for R3F to match desired zero/orientation (same as Three.js)
  if (window.config.renderEngine === 'r3f') {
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
  
  // Wait for config
  if (!window.config) {
    console.log('Waiting for config...');
    setTimeout(() => window.initializeR3fSketch(), 100);
    return;
  }
  
  // Cleanup existing
  const existingRoot = document.getElementById('r3f-root');
  if (existingRoot) {
    existingRoot.remove();
  }
  
  // Cleanup previous instance
  if (window.__threeInstance) {
    window.__threeInstance.dispose();
  }
  
  // Create container
  const container = document.createElement('div');
  container.id = 'r3f-root';
  container.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    pointer-events: none;
  `;
  document.body.appendChild(container);
  
  // Create and initialize Three.js instance
  try {
    const fractalTree = new FractalTreeThree();
    window.__threeInstance = fractalTree;
    fractalTree.init(container);
    
    console.log('Three.js fractal tree initialized successfully!');
    
  } catch (error) {
    console.error('Error initializing Three.js fractal tree:', error);
    container.innerHTML = `<div style="color: red; padding: 20px; background: black;">
      Three.js Error: ${error.message}
    </div>`;
  }
}; 