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
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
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
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 5000);
  camera.position.set(0, window.config.startingSize * 1.5, window.config.startingSize * 4);
  camera.lookAt(0, window.config.startingSize, 0);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
  directionalLight.position.set(100, 200, 300);
  scene.add(directionalLight);
  
  // Function to update light properties based on config
  function updateLightSettings() {
    if (window.config.enableLighting) {
      directionalLight.visible = true;
      ambientLight.visible = true;
      directionalLight.intensity = window.config.lightIntensity / 100 * 0.8;
      ambientLight.intensity = 0.5 + (window.config.lightIntensity / 100) * 0.3;

      const lightXRad = THREE.MathUtils.degToRad(window.config.lightAngleX);
      const lightYRad = THREE.MathUtils.degToRad(window.config.lightAngleY);
      
      directionalLight.position.set(
        300 * Math.cos(lightYRad) * Math.sin(lightXRad),
        300 * Math.sin(lightYRad),
        300 * Math.cos(lightYRad) * Math.cos(lightXRad)
      ).normalize().multiplyScalar(300);
    } else {
      directionalLight.visible = false;
      ambientLight.visible = true;
      ambientLight.intensity = 0.9;
    }
  }

  // Store tree root for easy replacement
  let treeRoot = new THREE.Group();
  scene.add(treeRoot);

  // Helper: Convert [r,g,b] to hex for THREE.Color
  function getThreeColor(rgbArray) {
    if (!rgbArray || rgbArray.length < 3) return new THREE.Color(0x000000);
    return new THREE.Color(rgbArray[0]/255, rgbArray[1]/255, rgbArray[2]/255);
  }

  // Helper: Get material for a given depth
  function getMaterial(depth, scrollProgress) {
    let color;
    const isOutline = window.config.fillType === 'outline';
    const isSidewalls = window.config.fillType === 'sidewalls';

    switch(window.config.fillType) {
      case 'outline':
        color = getThreeColor(window.config.brandColor);
        break;
      case 'solid':
        color = getThreeColor((depth === 0) ? window.config.baseColor : window.config.brandColor);
        break;
      case 'sidewalls':
         color = getThreeColor((depth === 0) ? window.config.baseColor : window.config.brandColor);
         break;
      case 'gradient':
      default:
        const colorIndex = constrain(map(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 0, window.config.intermediateColors.length - 1);
        const lowerIndex = Math.floor(colorIndex);
        const upperIndex = Math.ceil(colorIndex);
        const blendFactor = colorIndex - lowerIndex;
        let blendedRgb;
        if (lowerIndex === upperIndex || !window.config.intermediateColors[upperIndex]) {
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

    const materialParams = {
      color: color,
      roughness: 0.7,
      metalness: 0.1,
      wireframe: isOutline,
    };
    
    if (isSidewalls) {
        materialParams.wireframe = false; 
    }

    const material = new THREE.MeshStandardMaterial(materialParams);
    
    // For outline, ensure strokes are visible if Three.js handles strokeWeight similarly
    // Three.js wireframe doesn't have a direct "strokeWeight" like 2D contexts.
    // LineMaterial could be used for more control, but MeshStandardMaterial with wireframe is simpler.
    // If window.config.strokeWeight is small, wireframe might be hard to see.

    if (isOutline) {
        return new THREE.MeshBasicMaterial({ color: color, wireframe: true });
    }
    return material;
  }

  // Recursive function to build the tree
  // p1 and p2 are THREE.Vector2 representing the base segment of the current square
  function buildBranch(p1_base_world, p2_base_world, depth, maxDepth, actualParentGroup, scrollProgress) {
    if (depth >= maxDepth) return;

    const segment_base = new THREE.Vector2().subVectors(p2_base_world, p1_base_world);
    const length = segment_base.length();

    if (length < 0.5) return;
    const angle_base_rad = segment_base.angle(); 

    const midPoint_base_world = new THREE.Vector2().addVectors(p1_base_world, p2_base_world).multiplyScalar(0.5);
    const up_vec_normalized = new THREE.Vector2(-segment_base.y, segment_base.x).normalize();
    const center_of_square_world = midPoint_base_world.clone().add(up_vec_normalized.clone().multiplyScalar(length / 2));
    
    const currentPixelDepth = getPixelDepth(depth);
    const geometry = new THREE.BoxGeometry(length, length, currentPixelDepth);
    const material = getMaterial(depth, scrollProgress);
    const cubeMesh = new THREE.Mesh(geometry, material);

    cubeMesh.position.set(center_of_square_world.x, center_of_square_world.y, -currentPixelDepth / 2);
    cubeMesh.rotation.z = angle_base_rad;
    actualParentGroup.add(cubeMesh);

    const p1_top_world = p1_base_world.clone().add(up_vec_normalized.clone().multiplyScalar(length));
    const p2_top_world = p2_base_world.clone().add(up_vec_normalized.clone().multiplyScalar(length));
    
    const p1_arg_for_triangle_calc = p2_top_world; 
    const p2_arg_for_triangle_calc = p1_top_world;

    const branchAngleDeg = window.config.branchAngle;
    const branchAngle1Rad = THREE.MathUtils.degToRad(90 - branchAngleDeg);
    const branchAngle2Rad = THREE.MathUtils.degToRad(branchAngleDeg);
    const angle3Rad = Math.PI - branchAngle1Rad - branchAngle2Rad;

    if (Math.abs(Math.sin(angle3Rad)) < 0.0001) return; 

    const vec_p1_to_p2_for_triangle = new THREE.Vector2().subVectors(p2_arg_for_triangle_calc, p1_arg_for_triangle_calc);
    const len_vec_p1_to_p2_for_triangle = vec_p1_to_p2_for_triangle.length();

    if (len_vec_p1_to_p2_for_triangle < 0.5) return;

    const len_p1_to_apex = len_vec_p1_to_p2_for_triangle * Math.sin(branchAngle2Rad) / Math.sin(angle3Rad);

    const x_comp = vec_p1_to_p2_for_triangle.x;
    const y_comp = vec_p1_to_p2_for_triangle.y;

    const cosAngle1 = Math.cos(branchAngle1Rad);
    const sinAngle1 = Math.sin(branchAngle1Rad);

    const eq1 = p1_arg_for_triangle_calc.x * x_comp + p1_arg_for_triangle_calc.y * y_comp + len_p1_to_apex * len_vec_p1_to_p2_for_triangle * cosAngle1;
    const eq2 = p2_arg_for_triangle_calc.y * x_comp - p2_arg_for_triangle_calc.x * y_comp + len_p1_to_apex * len_vec_p1_to_p2_for_triangle * sinAngle1;
    
    const factor = 1 / (len_vec_p1_to_p2_for_triangle * len_vec_p1_to_p2_for_triangle);
    
    const apex_world_x = factor * (x_comp * eq1 - y_comp * eq2);
    const apex_world_y = factor * (y_comp * eq1 + x_comp * eq2);
    const apex_world = new THREE.Vector2(apex_world_x, apex_world_y);

    const nextMaxDepth = getCurrentDepth(scrollProgress);

    buildBranch(apex_world, p1_top_world, depth + 1, nextMaxDepth, actualParentGroup, scrollProgress);
    buildBranch(p2_top_world, apex_world, depth + 1, nextMaxDepth, actualParentGroup, scrollProgress);
  }

  // Helper: Get pixel depth for a given level
  function getPixelDepth(depth) {
    let d = window.config.pixelDepth;
    if (window.config.depthByLevel) {
      d = Math.max(0.1, window.config.pixelDepth * (1.0 - (depth / window.config.maxDepth) * 0.9));
    }
    return d > 0.01 ? d : 0.01;
  }

  // Helper: Remove old tree from scene and dispose resources
  function clearTree() {
    if (treeRoot) {
      while(treeRoot.children.length > 0){ 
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
  }
  
  // Build and add the tree to the scene
  function updateTree(scrollProgress) {
    clearTree();
    updateLightSettings();

    const initialSize = window.config.startingSize;
    const maxDepthVal = getCurrentDepth(scrollProgress);
    
    // Base of the first square. Positioned at y=0 in its local space, which is then moved by treeRoot.position
    const p1Start = new THREE.Vector2(-initialSize / 2, 0); 
    const p2Start = new THREE.Vector2(initialSize / 2, 0);
    
    buildBranch(p1Start, p2Start, 0, maxDepthVal, treeRoot, scrollProgress);
    treeRoot.userData.lastMaxDepth = maxDepthVal;
  }

  // Helper: Get current tree depth based on scroll/growth
  function getCurrentDepth(scrollProgress) {
    const growthStartPercent = window.config.growthStart;
    const growthEndPercent = window.config.growthEnd;
    
    const actualGrowthStart = Math.min(growthStartPercent, growthEndPercent - 0.01);
    const actualGrowthEnd = Math.max(growthEndPercent, growthStartPercent + 0.01);

    const normalizedScroll = constrain(
      map(scrollProgress * 100, actualGrowthStart, actualGrowthEnd, 0, 1),
      0, 1
    );
    let depth = Math.floor(map(normalizedScroll, 0, 1, window.config.startDepth, window.config.maxDepth));
    return Math.max(window.config.startDepth, depth);
  }

  // Animation state
  let lastTime = performance.now();
  let zoomFactor = 1.0;
  let targetZoom = 1.0;
  let needsFullUpdate = true;
  let lastScrollProgress = -1;

  // Animation loop
  function animate() {
    window.__threeAnimationFrameId = requestAnimationFrame(animate);

    const now = performance.now();
    const deltaTime = (now - lastTime) / 1000;
    lastTime = now;

    // Scroll progress
    const scrollMax = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const currentScrollY = window.scrollY;
    const scrollProgress = constrain(currentScrollY / scrollMax, 0, 1);

    targetZoom = map(scrollProgress, 0, 1, 1.0, window.config.maxZoom);
    zoomFactor = lerp(zoomFactor, targetZoom, window.config.zoomSpeed * (deltaTime * 60));
    if (scrollProgress < 0.01 && Math.abs(targetZoom - 1.0) < 0.01) {
        zoomFactor = lerp(zoomFactor, 1.0, 0.1 * (deltaTime * 60));
        if (Math.abs(zoomFactor-1.0) < 0.001) zoomFactor = 1.0;
    }
    
    let configDrivenUpdate = false;
    if (window.controlPanel && window.controlPanel.isUpdateNeeded()) {
        window.controlPanel.resetUpdateFlag();
        configDrivenUpdate = true;
    }

    // Animate auto-rotation
    if (window.config.autoRotate) {
      window.config.rotationY += window.config.rotationSpeed * deltaTime * 0.2;
      window.config.rotationZ += window.config.rotationSpeed * deltaTime * 0.1;
      if (window.config.rotationY > 180) window.config.rotationY -= 360;
      if (window.config.rotationY < -180) window.config.rotationY += 360;
      if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
      if (window.config.rotationZ < -180) window.config.rotationZ += 360;
    }

    // Animate auto-move
    if (window.config.autoMove) {
      window.config.movePhase += window.config.moveSpeed * deltaTime;
      if (window.config.movePhase > Math.PI * 2) window.config.movePhase -= Math.PI * 2;
      const xRange = 30;
      const yRange = 15;
      const zRange = 100;
      
      const targetXPercent = 50 + xRange * Math.sin(window.config.movePhase);
      const targetYPercent = 50 + yRange * Math.cos(window.config.movePhase * 0.3);
      const targetZ = zRange * Math.sin(window.config.movePhase * 0.5);

      window.config.xPosition = lerp(window.config.xPosition, targetXPercent, 0.05 * (deltaTime*60) );
      window.config.yPosition = lerp(window.config.yPosition, targetYPercent, 0.03 * (deltaTime*60) );
      window.config.zPosition = lerp(window.config.zPosition, targetZ, 0.05 * (deltaTime*60) );
    }

    // Animate auto-angle
    if (window.config.autoAngle) {
      window.config.anglePhase += window.config.angleSpeed * deltaTime;
      if (window.config.anglePhase > Math.PI * 2) window.config.anglePhase -= Math.PI * 2;
      const minAngle = 15;
      const maxAngle = 75;
      const range = maxAngle - minAngle;
      const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(window.config.anglePhase));
      if (Math.abs(window.config.branchAngle - newAngle) > 0.1) {
          window.config.branchAngle = newAngle;
          configDrivenUpdate = true;
      }
    }

    // Animate auto-depth
    if (window.config.autoDepth) {
      window.config.depthPhase += 0.2 * deltaTime;
      if (window.config.depthPhase > Math.PI * 2) window.config.depthPhase -= Math.PI * 2;
      const minDepth = 1;
      const maxDepth = 25;
      const rangeDepth = maxDepth - minDepth;
      const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(window.config.depthPhase));
      if (Math.abs(window.config.pixelDepth - newDepth) > 0.1) {
          window.config.pixelDepth = newDepth;
          configDrivenUpdate = true;
      }
    }
    
    const xPos = map(window.config.xPosition, 0, 100, -window.innerWidth / 3, window.innerWidth / 3);
    const yPos = map(window.config.yPosition, 0, 100, window.innerHeight / 4, -window.innerHeight / 3);

    const newCalculatedDepth = getCurrentDepth(scrollProgress);
    if (needsFullUpdate || configDrivenUpdate || treeRoot.userData.lastMaxDepth !== newCalculatedDepth) {
      updateTree(scrollProgress);
      needsFullUpdate = false;
    }
    lastScrollProgress = scrollProgress;
    
    if (treeRoot) {
      treeRoot.position.set(xPos, yPos, window.config.zPosition);
      treeRoot.rotation.x = THREE.MathUtils.degToRad(window.config.rotationX);
      treeRoot.rotation.y = THREE.MathUtils.degToRad(window.config.rotationY);
      treeRoot.rotation.z = THREE.MathUtils.degToRad(window.config.rotationZ);
      treeRoot.scale.set(zoomFactor, zoomFactor, zoomFactor);
    }

    renderer.render(scene, camera);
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
    camera.position.set(0, window.config.startingSize * 1.5, window.config.startingSize * 4);
    camera.lookAt(0, window.config.startingSize, 0);
    needsFullUpdate = true;
  };
  window.addEventListener('resize', resizeHandler);
  window.__threeResizeHandler = resizeHandler;

  // Listen for scroll to trigger depth/zoom updates
  let scrollDebounceTimeout;
  window.addEventListener('scroll', () => {
    clearTimeout(scrollDebounceTimeout);
    scrollDebounceTimeout = setTimeout(() => {
        const currentScrollMax = Math.max(1, document.body.scrollHeight - window.innerHeight);
        const currentScrollProg = constrain(window.scrollY / currentScrollMax, 0, 1);
        if (treeRoot.userData.lastMaxDepth !== getCurrentDepth(currentScrollProg)) {
            needsFullUpdate = true;
        }
    }, 30);
  });

  // Listen for color changes from controlPanel
  window.addEventListener('colorChanged', () => {
    console.log("ThreeSketch: colorChanged event received");
    needsFullUpdate = true;
  });

  console.log('Three.js Boxcurve Tree V4 (Corrected Pythagoras) initialized');
  needsFullUpdate = true; // Ensure initial draw
}; 