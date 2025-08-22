/**
 * BoxCurve Background - Standalone Three.js Pythagoras Tree Fractal
 * Drop this file into any website for an animated fractal background
 * Requires Three.js to be loaded before this script
 * 
 * Note: For outline rendering, this requires Three.js addons:
 * - LineSegments2
 * - LineMaterial  
 * - LineSegmentsGeometry
 */

class BoxCurveBackground {
  constructor(options = {}) {
    // Exact settings from backgroundsettings.json
    this.config = {
      // Tree structure
      maxDepth: 8,
      startDepth: 2,
      branchAngle: 38.540219034078305,
      branchAngleMin: 37,
      branchAngleMax: 54,
      startingSize: 120,
      scaleFactor: 0.7,
      
      // Animation and timing
      autoRotate: true,
      rotationSpeed: 0.7,
      autoMove: true,
      moveSpeed: 0.3,
      autoAngle: true,
      angleSpeed: 0.3,
      autoDepth: true,
      
      // Position and orientation
      rotationX: 0,
      rotationY: 85.3618499998754,
      rotationZ: 328.45394999992965, // Added 180 degrees for initial flip
      xPosition: 0, // Centered horizontally
      yPosition: 5, // More centered vertically
      zPosition: 21.775574440180783,
      
      // Visual appearance
      fillType: 'outline',
      baseColor: [240, 78, 35],
      brandColor: [240, 78, 35],
      strokeWeight: 2,
      pixelDepth: 14.268230093411823,
      depthByLevel: true,
      
      // Lighting
      enableLighting: true,
      lightIntensity: 80,
      lightAngleX: 45,
      lightAngleY: 45,
      
      // Zoom and growth
      maxZoom: 1.1,
      zoomSpeed: 0.1,
      growthStart: 2,
      growthEnd: 100,
      
      // Animation phases
      movePhase: 4.16862346409595,
      anglePhase: 5.323871621020864,
      depthPhase: 6.209942849740361,
      
      // Override with user options
      ...options
    };

    // Baseline orientation for Three.js
    this.baseline = {
      rotationX: 0,
      rotationY: -180,
      rotationZ: -180,
      xPosition: 49,
      yPosition: 41,
      zPosition: -100
    };

    // Three.js objects
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.treeRoot = null;
    this.animationId = null;
    
    // Animation state
    this.lastTime = performance.now();
    this.zoomFactor = 1.0;
    this.targetZoom = 1.0;
    this.cubesDrawn = 0;
    this.renderTime = 0;
    this.prevAutoMove = this.config.autoMove;

    this.intermediateColors = this.calculateIntermediateColors();
    this.needsUpdate = false;
  }

  // Utility functions
  lerp(start, stop, amt) {
    return amt * (stop - start) + start;
  }

  constrain(n, low, high) {
    return Math.max(Math.min(n, high), low);
  }

  map(n, start1, stop1, start2, stop2) {
    return ((n - start1) / (stop1 - start1)) * (stop2 - start2) + start2;
  }

  // Calculate intermediate colors for gradient - exact match from original
  calculateIntermediateColors() {
    return [
      this.config.baseColor,
      [80, 30, 80],  // Purple
      [120, 40, 70], // Maroon
      [180, 60, 60], // Dark Red
      this.config.brandColor
    ];
  }

  // Convert [r,g,b] to hex
  rgbToHex(rgb) {
    return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  }

  // Get color for a given depth
  getColor(depth, scrollProgress) {
    let fillColor;
    switch(this.config.fillType) {
      case 'outline':
        fillColor = this.config.brandColor;
        break;
      case 'solid':
        fillColor = (depth === 0) ? this.config.baseColor : this.config.brandColor;
        break;
      case 'gradient':
      default:
        const colorIndex = this.constrain(
          this.map(depth, 0, this.config.maxDepth, 0, this.intermediateColors.length - 1), 
          0, 
          this.intermediateColors.length - 1
        );
        const lowerIndex = Math.floor(colorIndex);
        const upperIndex = Math.ceil(colorIndex);
        const blendFactor = colorIndex - lowerIndex;
        if (lowerIndex === upperIndex) {
          fillColor = this.intermediateColors[lowerIndex];
        } else {
          fillColor = [
            this.lerp(this.intermediateColors[lowerIndex][0], this.intermediateColors[upperIndex][0], blendFactor),
            this.lerp(this.intermediateColors[lowerIndex][1], this.intermediateColors[upperIndex][1], blendFactor),
            this.lerp(this.intermediateColors[lowerIndex][2], this.intermediateColors[upperIndex][2], blendFactor)
          ];
        }
        break;
    }
    return this.rgbToHex(fillColor);
  }

  // Compute current depth based on scroll progress
  getCurrentDepth(scrollProgress) {
    const normalizedScroll = this.constrain(
      this.map(scrollProgress * 100, this.config.growthStart, this.config.growthEnd, 0, 1),
      0, 1
    );
    return Math.floor(this.map(normalizedScroll, 0, 1, this.config.startDepth, this.config.maxDepth));
  }

  // Initialize the Three.js scene
  init(containerId = null) {
    // Remove any existing canvas
    const canvases = document.querySelectorAll('canvas');
    canvases.forEach(canvas => canvas.remove());

    // Create or get container
    let container;
    if (containerId) {
      container = document.getElementById(containerId);
      if (!container) {
        console.error(`Container with ID '${containerId}' not found`);
        return false;
      }
    } else {
      // Create a new root div
      const oldRoot = document.getElementById('boxcurve-background');
      if (oldRoot) oldRoot.remove();
      
      container = document.createElement('div');
      container.id = 'boxcurve-background';
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.width = '100%';
      container.style.height = '100%';
      container.style.zIndex = '-1';
      container.style.pointerEvents = 'none';
      document.body.appendChild(container);
    }

    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0xffffff, 1);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Create scene
    this.scene = new THREE.Scene();

    // Create camera
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
    const maxTreeSize = this.config.startingSize * Math.pow(this.config.scaleFactor, this.config.maxDepth) * 2 + 200;
    const fov = this.camera.fov * (Math.PI / 180);
    const fitHeightDistance = maxTreeSize / (2 * Math.tan(fov / 2));
    const fitWidthDistance = maxTreeSize / (2 * Math.tan(fov / 2) * this.camera.aspect);
    const distance = Math.max(fitHeightDistance, fitWidthDistance);
    this.camera.position.set(0, 0, distance * 1.2);

    // Lighting
    const light = new THREE.DirectionalLight(0xffffff, this.config.lightIntensity / 100);
    light.position.set(1, 1, 2);
    this.scene.add(light);
    light.visible = this.config.enableLighting;

    // Handle window resize
    this.resizeHandler = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.treeRoot) this.updateTree(0); // Rebuild tree on resize
    };
    window.addEventListener('resize', this.resizeHandler);

    // Listen for scroll to trigger update
    this.scrollHandler = () => {
      if (this.treeRoot) {
        const scrollProgress = this.constrain(window.scrollY / (document.body.scrollHeight - window.innerHeight), 0, 1);
        this.updateTree(scrollProgress);
      }
    };
    window.addEventListener('scroll', this.scrollHandler);

    // Start animation
    this.animate();
    
    console.log('BoxCurve Background initialized');
    return true;
  }

  // Draw a single cube
  drawCube(p1, p2, depth, scrollProgress) {
    // Calculate cube geometry
    const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
    const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
    const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
    const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
    
    // Calculate depth
    let d = this.config.pixelDepth;
    if (this.config.depthByLevel) {
      d *= (1.0 - (depth / this.config.maxDepth) * 0.5);
    }
    
    // Compute size and orientation
    const size = Math.hypot(p1_to_p2[0], p1_to_p2[1]);
    const vx = p2[0] - p1[0];
    const vy = p2[1] - p1[1];
    const angleZ = Math.atan2(vy, vx);
    
    // Compute centroid
    const cx = (p1[0] + p2[0] + p3[0] + p4[0]) / 4;
    const cy = (p1[1] + p2[1] + p3[1] + p4[1]) / 4;
    const colorHex = this.getColor(depth, scrollProgress);
    
    // Create cube group
    const cubeGroup = new THREE.Group();
    cubeGroup.position.set(cx, cy, 0);
    cubeGroup.rotation.z = angleZ;
    
    // Create geometry - exact match from original
    if (this.config.fillType === 'outline') {
      const geo = new THREE.BoxGeometry(size, size, d);
      const edges = new THREE.EdgesGeometry(geo);
      
      // Use LineSegments2 if available, fallback to basic LineSegments
      if (typeof THREE.LineSegments2 !== 'undefined' && typeof THREE.LineMaterial !== 'undefined' && typeof THREE.LineSegmentsGeometry !== 'undefined') {
        const lsGeo = new THREE.LineSegmentsGeometry().fromEdgesGeometry(edges);
        const mat = new THREE.LineMaterial({
          color: colorHex,
          linewidth: this.config.strokeWeight,
          worldUnits: true
        });
        mat.resolution.set(window.innerWidth, window.innerHeight);
        const lines = new THREE.LineSegments2(lsGeo, mat);
        lines.position.set(0, 0, -d / 2);
        cubeGroup.add(lines);
      } else {
        // Fallback to basic line rendering
        const mat = new THREE.LineBasicMaterial({ color: colorHex });
        const lines = new THREE.LineSegments(edges, mat);
        lines.position.set(0, 0, -d / 2);
        cubeGroup.add(lines);
      }
      geo.dispose();
      edges.dispose();
    } else {
      const geo = new THREE.BoxGeometry(size, size, d);
      const mat = new THREE.MeshStandardMaterial({ 
        color: colorHex, 
        roughness: 0.4, 
        metalness: 0.1 
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, -d / 2);
      cubeGroup.add(mesh);
    }
    
    this.treeRoot.add(cubeGroup);
    this.cubesDrawn++;
    return [p3, p4];
  }

  // Compute triangle coordinates for branching
  drawTriangle(p1, p2, scrollProgress) {
    const angle = this.config.branchAngle;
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

  // Recursively generate tree
  generateTree(coordSet, depth, maxDepth, scrollProgress) {
    if (depth >= maxDepth) return;
    const [p1, p2] = coordSet;
    const topPoints = this.drawCube(p1, p2, depth, scrollProgress);
    const triangles = this.drawTriangle(topPoints[0], topPoints[1], scrollProgress);
    triangles.forEach(nextSet => {
      this.generateTree(nextSet, depth + 1, maxDepth, scrollProgress);
    });
  }

  // Clear existing tree
  clearTree() {
    if (this.treeRoot) {
      this.scene.remove(this.treeRoot);
      this.treeRoot.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.treeRoot = null;
    }
  }

  // Update tree based on scroll progress
  updateTree(scrollProgress) {
    this.cubesDrawn = 0;
    this.clearTree();
    this.treeRoot = new THREE.Group();
    
    // Apply position offsets
    const actualXPercent = this.baseline.xPosition + this.config.xPosition;
    const actualYPercent = this.baseline.yPosition + this.config.yPosition;
    const actualZ = this.baseline.zPosition + this.config.zPosition;
    const x = this.map(actualXPercent, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const y = this.map(actualYPercent, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    this.treeRoot.position.set(x, y, actualZ);
    
    // Generate tree
    const size = this.config.startingSize;
    const p1 = [-size / 2, size / 2];
    const p2 = [size / 2, size / 2];
    const maxDepth = this.getCurrentDepth(scrollProgress);
    this.generateTree([p1, p2], 0, maxDepth, scrollProgress);
    this.scene.add(this.treeRoot);
  }

  // Main animation loop
  animate() {
    const now = performance.now();
    const deltaTime = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Get scroll progress
    const scrollProgress = this.constrain(
      window.scrollY / (document.body.scrollHeight - window.innerHeight), 
      0, 1
    );
    
    // Update zoom
    this.targetZoom = this.map(scrollProgress, 0, 1, 1.0, this.config.maxZoom);
    this.zoomFactor += (this.targetZoom - this.zoomFactor) * this.config.zoomSpeed;
    if (scrollProgress < 0.01) {
      this.zoomFactor = this.lerp(this.zoomFactor, 1.0, 0.1);
      if (Math.abs(this.zoomFactor - 1.0) < 0.01) this.zoomFactor = 1.0;
    }

    // Auto rotation
    if (this.config.autoRotate) {
      this.config.rotationY += this.config.rotationSpeed * deltaTime * 15;
      this.config.rotationZ += this.config.rotationSpeed * deltaTime * 5;
      if (this.config.rotationY > 180) this.config.rotationY -= 360;
      if (this.config.rotationZ > 180) this.config.rotationZ -= 360;
    }

    // Animate auto-movement - exact match from updated threeSketch.js
    if (this.config.autoMove && this.config.moveSpeed > 0) {
      // Continuously increment the move phase for smooth animation
      this.config.movePhase += this.config.moveSpeed * deltaTime;
      
      // Keep phase within 0 to 2π to prevent overflow
      if (this.config.movePhase > Math.PI * 2) {
        this.config.movePhase -= Math.PI * 2;
      }
      
      // Reduced movement ranges for more subtle animation
      const xRange = 8;   // Reduced from 30 to 8
      const yRange = 3;   // Reduced from 8 to 3  
      const zRange = 25;  // Reduced from 100 to 25
      const newX = 0 + xRange * Math.sin(this.config.movePhase);
      const newY = 0 + yRange * Math.cos(this.config.movePhase * 0.3);
      const newZ = 0 + zRange * Math.sin(this.config.movePhase * 0.5);
      this.config.xPosition = newX;
      this.config.yPosition = newY;
      this.config.zPosition = newZ;
    }
    this.prevAutoMove = this.config.autoMove;

    // Auto angle animation
    if (this.config.autoAngle) {
      this.config.anglePhase += this.config.angleSpeed * deltaTime;
      if (this.config.anglePhase > Math.PI * 2) this.config.anglePhase -= Math.PI * 2;
      const minAngle = this.config.branchAngleMin;
      const maxAngle = this.config.branchAngleMax;
      const range = maxAngle - minAngle;
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(this.config.anglePhase));
      this.config.branchAngle = newAngle;
      // Force tree update/redraw when angle changes
      this.needsUpdate = true;
    }

    // Auto depth animation
    if (this.config.autoDepth) {
      this.config.depthPhase += 0.2 * deltaTime;
      if (this.config.depthPhase > Math.PI * 2) this.config.depthPhase -= Math.PI * 2;
      const minDepth = 5;
      const maxDepth = 25;
      const rangeDepth = maxDepth - minDepth;
      const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(this.config.depthPhase));
      this.config.pixelDepth = newDepth;
    }

    // Rebuild tree if config changed or on first frame - exact match from original
    if (!this.treeRoot || this.isUpdateNeeded()) {
      this.updateTree(scrollProgress);
      this.resetUpdateFlag();
    }

    // Apply transformations
    if (this.treeRoot) {
      const rotXDeg = this.baseline.rotationX + this.config.rotationX;
      const rotYDeg = this.baseline.rotationY + this.config.rotationY;
      const rotZDeg = this.baseline.rotationZ + this.config.rotationZ;
      this.treeRoot.rotation.x = THREE.MathUtils.degToRad(rotXDeg);
      this.treeRoot.rotation.y = THREE.MathUtils.degToRad(rotYDeg);
      this.treeRoot.rotation.z = THREE.MathUtils.degToRad(rotZDeg);
      this.treeRoot.scale.set(this.zoomFactor, this.zoomFactor, this.zoomFactor);
    }

    // Render
    const startRender = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.renderTime = performance.now() - startRender;

    this.animationId = requestAnimationFrame(() => this.animate());
  }

  // Check if update is needed (like original control panel)
  isUpdateNeeded() {
    return this.needsUpdate;
  }

  // Reset update flag (like original control panel)
  resetUpdateFlag() {
    this.needsUpdate = false;
  }

  // Update configuration
  updateConfig(newConfig) {
    Object.assign(this.config, newConfig);
    this.intermediateColors = this.calculateIntermediateColors();
    this.needsUpdate = true;
  }

  // Cleanup
  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
    
    if (this.scrollHandler) {
      window.removeEventListener('scroll', this.scrollHandler);
    }
    
    this.clearTree();
    
    if (this.renderer) {
      this.renderer.dispose();
      const container = this.renderer.domElement.parentNode;
      if (container) {
        container.removeChild(this.renderer.domElement);
      }
    }
    
    const backgroundDiv = document.getElementById('boxcurve-background');
    if (backgroundDiv) {
      backgroundDiv.remove();
    }
  }
}

// Auto-initialize if Three.js is available
if (typeof THREE !== 'undefined') {
  // Create global instance
  window.BoxCurveBackground = BoxCurveBackground;
  
  // Auto-start with classic preset
  window.addEventListener('DOMContentLoaded', () => {
    if (!window.boxCurveInstance) {
      window.boxCurveInstance = new BoxCurveBackground();
      window.boxCurveInstance.init();
    }
  });
} else {
  console.warn('BoxCurve Background requires Three.js to be loaded first');
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BoxCurveBackground;
} 