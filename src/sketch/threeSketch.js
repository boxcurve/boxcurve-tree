import * as THREE from 'three';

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

  // Add a simple cube as a placeholder
  const geometry = new THREE.BoxGeometry(100, 100, 100);
  const material = new THREE.MeshStandardMaterial({ color: 0xF04E23 });
  const cube = new THREE.Mesh(geometry, material);
  scene.add(cube);

  // Add a light
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(1, 1, 2);
  scene.add(light);

  // Animation loop
  let animationFrameId;
  function animate() {
    animationFrameId = requestAnimationFrame(animate);
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.01;
    renderer.render(scene, camera);
  }
  animate();

  // Store the animation frame ID for cleanup
  window.__threeAnimationFrameId = animationFrameId;
  
  // Store references for cleanup
  window.__threeRenderer = renderer;
  window.__threeScene = scene;

  // Handle window resize
  const resizeHandler = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', resizeHandler);
  
  // Store the resize handler for cleanup
  window.__threeResizeHandler = resizeHandler;

  console.log('Three.js sketch initialized');
}; 