import React from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import { MeshStandardMaterial, DirectionalLight } from 'three';

function SpinningBox() {
  const meshRef = React.useRef();
  React.useEffect(() => {
    let frame;
    function animate() {
      if (meshRef.current) {
        meshRef.current.rotation.x += 0.01;
        meshRef.current.rotation.y += 0.01;
      }
      frame = requestAnimationFrame(animate);
    }
    animate();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color={0xF04E23} />
    </mesh>
  );
}

function R3FScene() {
  return (
    <Canvas style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: -1, pointerEvents: 'none', background: '#fff' }} camera={{ position: [0, 0, 8], fov: 60 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[1, 1, 2]} intensity={1} />
      <SpinningBox />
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
  createRoot(rootDiv).render(<R3FScene />);
  console.log('R3F (React Three Fiber) sketch initialized');
}; 