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
  renderer.setClearColor(0xffffff, 1); // White background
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

  // Create an orthographic camera to match p5's 2D rendering more closely
  const camera = new THREE.OrthographicCamera(
    window.innerWidth / -2, window.innerWidth / 2,
    window.innerHeight / 2, window.innerHeight / -2,
    0.1, 2000
  );
  camera.position.set(0, 0, 1000);
  camera.lookAt(0, 0, 0);

  // Store tree root for easy replacement
  let treeRoot = new THREE.Group();
  scene.add(treeRoot);

  // Helper: RGB array to THREE.Color
  function getThreeColor(rgbArray) {
    if (!rgbArray || rgbArray.length < 3) return new THREE.Color(0xffffff);
    return new THREE.Color(rgbArray[0]/255, rgbArray[1]/255, rgbArray[2]/255);
  }

  // Create edges-only geometry (for outline mode)
  function createSquareEdges(size) {
    const halfSize = size / 2;
    
    // Create points for square edges only
    const points = [];
    // Bottom edge
    points.push(new THREE.Vector3(-halfSize, -halfSize, 0));
    points.push(new THREE.Vector3(halfSize, -halfSize, 0));
    
    // Right edge
    points.push(new THREE.Vector3(halfSize, -halfSize, 0));
    points.push(new THREE.Vector3(halfSize, halfSize, 0));
    
    // Top edge
    points.push(new THREE.Vector3(halfSize, halfSize, 0));
    points.push(new THREE.Vector3(-halfSize, halfSize, 0));
    
    // Left edge
    points.push(new THREE.Vector3(-halfSize, halfSize, 0));
    points.push(new THREE.Vector3(-halfSize, -halfSize, 0));
    
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }

  // Create a square for a given position, size, and depth
  function createSquare(x, y, z, size, depth, angle, scrollProgress) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.z = angle;
    
    // Get color and material based on depth and fill type
    const isOutline = window.config.fillType === 'outline' || window.config.fillType === 'sidewalls';
    let color;
    
    switch(window.config.fillType) {
      case 'solid':
        color = getThreeColor((depth === 0) ? window.config.baseColor : window.config.brandColor);
        break;
      case 'outline':
      case 'sidewalls':
        color = getThreeColor(window.config.brandColor);
        break;
      case 'gradient':
      default:
        const colorIndex = constrain(map(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 0, window.config.intermediateColors.length - 1);
        const lowerIndex = Math.floor(colorIndex);
        const upperIndex = Math.ceil(colorIndex);
        const blendFactor = colorIndex - lowerIndex;
        let blendedRgb;
        
        if (lowerIndex === upperIndex) {
          blendedRgb = window.config.intermediateColors[lowerIndex];
        } else {
          blendedRgb = [
            lerp(window.config.intermediateColors[lowerIndex][0], window.config.intermediateColors[upperIndex][0], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][1], window.config.intermediateColors[upperIndex][1], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][2], window.config.intermediateColors[upperIndex][2], blendFactor)
          ];
        }
        color = getThreeColor(blendedRgb);
        break;
    }
    
    if (isOutline) {
      // Create edges
      const edgesGeometry = createSquareEdges(size);
      const linesMaterial = new THREE.LineBasicMaterial({ 
        color: color,
        linewidth: window.config.strokeWeight // Note: this only works in certain browsers
      });
      const edges = new THREE.LineSegments(edgesGeometry, linesMaterial);
      group.add(edges);
    } else {
      // Create filled square (using PlaneGeometry for a flat square)
      const planeGeometry = new THREE.PlaneGeometry(size, size);
      const planeMaterial = new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(planeGeometry, planeMaterial);
      group.add(plane);
      
      // Add pixel depth if needed
      if (window.config.pixelDepth > 0) {
        const depthSize = getPixelDepth(depth);
        const extrudeSettings = {
          steps: 1,
          depth: depthSize,
          bevelEnabled: false
        };
        
        // Create square shape for extrusion
        const squareShape = new THREE.Shape();
        const halfSize = size / 2;
        squareShape.moveTo(-halfSize, -halfSize);
        squareShape.lineTo(halfSize, -halfSize);
        squareShape.lineTo(halfSize, halfSize);
        squareShape.lineTo(-halfSize, halfSize);
        squareShape.lineTo(-halfSize, -halfSize);
        
        const extrudeGeometry = new THREE.ExtrudeGeometry(squareShape, extrudeSettings);
        const extrudeMaterial = new THREE.MeshBasicMaterial({ 
          color: color,
          side: THREE.DoubleSide
        });
        
        const extrudeMesh = new THREE.Mesh(extrudeGeometry, extrudeMaterial);
        extrudeMesh.position.z = -depthSize; // Position behind the plane
        group.add(extrudeMesh);
      }
    }
    
    return group;
  }
  
  // Recursive function to build the tree following p5's drawTriangle logic exactly
  function buildPythagorasTree(x, y, z, size, depth, maxDepth, parentGroup, scrollProgress, angle = 0) {
    if (depth > maxDepth) return;
    
    // Create and add current square
    const square = createSquare(x, y, z, size, depth, angle, scrollProgress);
    parentGroup.add(square);
    
    if (depth < maxDepth) {
      // Calculate branch angle in radians
      const branchAngleRad = (window.config.branchAngle * Math.PI) / 180;
      
      // Calculate coordinates for the top side of the current square
      const halfSize = size / 2;
      
      // Calculate the next size based on scale factor
      const nextSize = size * window.config.scaleFactor;
      
      // This exactly follows p5's drawTriangle calculation:
      // 1. Top-right and top-left points of the current square
      const p1x = Math.cos(angle) * halfSize - Math.sin(angle) * halfSize + x;
      const p1y = Math.sin(angle) * halfSize + Math.cos(angle) * halfSize + y;
      
      const p2x = Math.cos(angle) * (-halfSize) - Math.sin(angle) * halfSize + x;
      const p2y = Math.sin(angle) * (-halfSize) + Math.cos(angle) * halfSize + y;
      
      // 2. Calculate the third point of the triangle using p5's drawTriangle formula
      const angle1 = (Math.PI * (90 - window.config.branchAngle)) / 180;
      const angle2 = (Math.PI * window.config.branchAngle) / 180;
      const angle3 = Math.PI - angle1 - angle2;
      
      // Calculate vectors
      const dx = p2x - p1x;
      const dy = p2y - p1y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      const p1_to_p3_length = distance * Math.sin(angle2) / Math.sin(angle3);
      
      // Calculate third point using the equations from p5's drawTriangle
      const equation_1 = p1x * dx + p1y * dy + p1_to_p3_length * distance * Math.cos(angle1);
      const equation_2 = p2y * dx - p2x * dy + p1_to_p3_length * distance * Math.sin(angle1);
      
      const factor = 1 / (distance * distance);
      const p3x = factor * (dx * equation_1 - dy * equation_2);
      const p3y = factor * (dy * equation_1 + dx * equation_2);
      
      // Calculate angles for the next branches
      const angleLeftBranch = Math.atan2(p3y - p1y, p3x - p1x);
      const angleRightBranch = Math.atan2(p3y - p2y, p3x - p2x);
      
      // Calculate positions for next branches
      const leftBranchX = (p3x + p1x) / 2;
      const leftBranchY = (p3y + p1y) / 2;
      
      const rightBranchX = (p3x + p2x) / 2;
      const rightBranchY = (p3y + p2y) / 2;
      
      // Recursively build left and right branches
      buildPythagorasTree(leftBranchX, leftBranchY, z, nextSize, depth + 1, maxDepth, parentGroup, scrollProgress, angleLeftBranch);
      buildPythagorasTree(rightBranchX, rightBranchY, z, nextSize, depth + 1, maxDepth, parentGroup, scrollProgress, angleRightBranch);
    }
  }
  
  // Helper: Get pixel depth for a given level
  function getPixelDepth(depth) {
    let d = window.config.pixelDepth;
    if (window.config.depthByLevel) {
      d = Math.max(1, window.config.pixelDepth * (1.0 - (depth / window.config.maxDepth) * 0.75));
    }
    return d > 0 ? d : 1;
  }
  
  // Clear tree and dispose resources
  function clearTree() {
    while (treeRoot.children.length > 0) {
      const child = treeRoot.children[0];
      treeRoot.remove(child);
      child.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(mat => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  }
  
  // Build and update the tree
  function updateTree(scrollProgress) {
    clearTree();
    
    // Calculate current max depth based on scroll progress
    const maxDepth = getCurrentDepth(scrollProgress);
    
    // Start with a square at the bottom center
    const initialSize = window.config.startingSize;
    
    // Convert screen percentage to actual world coordinates
    const xPos = map(window.config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const yPos = map(window.config.yPosition, 0, 100, window.innerHeight / 2, -window.innerHeight / 2);
    const zPos = window.config.zPosition;
    
    // Build tree starting from the bottom
    buildPythagorasTree(xPos, yPos, zPos, initialSize, 0, maxDepth, treeRoot, scrollProgress);
    
    // Apply overall rotation to the tree root
    treeRoot.rotation.x = THREE.MathUtils.degToRad(window.config.rotationX);
    treeRoot.rotation.y = THREE.MathUtils.degToRad(window.config.rotationY);
    treeRoot.rotation.z = THREE.MathUtils.degToRad(window.config.rotationZ);
  }
  
  // Helper: Get current tree depth based on scroll/growth
  function getCurrentDepth(scrollProgress) {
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
  let needsUpdate = true;
  
  // Animation loop
  function animate() {
    window.__threeAnimationFrameId = requestAnimationFrame(animate);
    
    const now = performance.now();
    const deltaTime = (now - lastTime) / 1000;
    lastTime = now;
    
    // Get scroll progress
    const scrollProgress = constrain(window.scrollY / (document.body.scrollHeight - window.innerHeight), 0, 1);
    
    // Update zoom factor
    targetZoom = map(scrollProgress, 0, 1, 1.0, window.config.maxZoom);
    zoomFactor += (targetZoom - zoomFactor) * window.config.zoomSpeed;
    
    if (scrollProgress < 0.01) {
      zoomFactor = lerp(zoomFactor, 1.0, 0.1);
      if (Math.abs(zoomFactor - 1.0) < 0.01) zoomFactor = 1.0;
    }
    
    // Check if control panel needs update
    if (window.controlPanel && window.controlPanel.isUpdateNeeded()) {
      needsUpdate = true;
      window.controlPanel.resetUpdateFlag();
    }
    
    // Handle auto-rotation
    if (window.config.autoRotate) {
      window.config.rotationY += window.config.rotationSpeed * deltaTime * 15;
      window.config.rotationZ += window.config.rotationSpeed * deltaTime * 5;
      
      if (window.config.rotationY > 180) window.config.rotationY -= 360;
      if (window.config.rotationY < -180) window.config.rotationY += 360;
      if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
      if (window.config.rotationZ < -180) window.config.rotationZ += 360;
      
      treeRoot.rotation.y = THREE.MathUtils.degToRad(window.config.rotationY);
      treeRoot.rotation.z = THREE.MathUtils.degToRad(window.config.rotationZ);
    }
    
    // Handle auto-move
    if (window.config.autoMove) {
      window.config.movePhase += window.config.moveSpeed * deltaTime;
      if (window.config.movePhase > Math.PI * 2) window.config.movePhase -= Math.PI * 2;
      
      const xRange = 30;
      const yRange = 15;
      const zRange = 100;
      
      const newX = 50 + xRange * Math.sin(window.config.movePhase);
      const newY = 50 + yRange * Math.cos(window.config.movePhase * 0.3);
      const newZ = zRange * Math.sin(window.config.movePhase * 0.5);
      
      window.config.xPosition = lerp(window.config.xPosition, newX, 0.05 * deltaTime * 60);
      window.config.yPosition = lerp(window.config.yPosition, newY, 0.03 * deltaTime * 60);
      window.config.zPosition = lerp(window.config.zPosition, newZ, 0.05 * deltaTime * 60);
      
      needsUpdate = true;
    }
    
    // Handle auto-angle
    if (window.config.autoAngle) {
      window.config.anglePhase += window.config.angleSpeed * deltaTime;
      if (window.config.anglePhase > Math.PI * 2) window.config.anglePhase -= Math.PI * 2;
      
      const minAngle = 15;
      const maxAngle = 75;
      const range = maxAngle - minAngle;
      
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(window.config.anglePhase));
      
      if (Math.abs(window.config.branchAngle - newAngle) > 0.1) {
        window.config.branchAngle = newAngle;
        needsUpdate = true;
      }
    }
    
    // Handle auto-depth
    if (window.config.autoDepth) {
      window.config.depthPhase += 0.2 * deltaTime;
      if (window.config.depthPhase > Math.PI * 2) window.config.depthPhase -= Math.PI * 2;
      
      const minDepth = 5;
      const maxDepth = 25;
      const rangeDepth = maxDepth - minDepth;
      
      const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(window.config.depthPhase));
      
      if (Math.abs(window.config.pixelDepth - newDepth) > 0.1) {
        window.config.pixelDepth = newDepth;
        needsUpdate = true;
      }
    }
    
    // Check if we need to update the tree
    const newDepth = getCurrentDepth(scrollProgress);
    if (needsUpdate || treeRoot.userData.lastDepth !== newDepth) {
      updateTree(scrollProgress);
      treeRoot.userData.lastDepth = newDepth;
      needsUpdate = false;
    }
    
    // Apply zoom
    treeRoot.scale.set(zoomFactor, zoomFactor, zoomFactor);
    
    // Render scene
    renderer.render(scene, camera);
  }
  
  // Start animation
  animate();
  
  // Store references for cleanup
  window.__threeRenderer = renderer;
  window.__threeScene = scene;
  
  // Handle window resize
  const resizeHandler = () => {
    // Update camera for orthographic
    camera.left = window.innerWidth / -2;
    camera.right = window.innerWidth / 2;
    camera.top = window.innerHeight / 2;
    camera.bottom = window.innerHeight / -2;
    camera.updateProjectionMatrix();
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsUpdate = true;
  };
  
  window.addEventListener('resize', resizeHandler);
  window.__threeResizeHandler = resizeHandler;
  
  // Listen for scroll
  window.addEventListener('scroll', () => {
    needsUpdate = true;
  });
  
  // Listen for color changes
  window.addEventListener('colorChanged', () => {
    needsUpdate = true;
  });
  
  console.log('Three.js Boxcurve Tree initialized with exact p5 rendering');
}; 