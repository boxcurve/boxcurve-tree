import { rgbToHex } from '../utils/helpers.js';

// SVG Export Module
class SVGExporter {
  constructor() {
    console.log('SVG Exporter initialized');
    this.setupExportButton();
  }

  setupExportButton() {
    const exportButton = document.getElementById('exportSVG');
    const exportStatus = document.getElementById('exportStatus');
    const exportQuality = document.getElementById('exportQuality');

    console.log('Export button:', exportButton);
    console.log('Export status:', exportStatus);
    console.log('Export quality:', exportQuality);

    if (exportButton) {
      exportButton.addEventListener('click', () => {
        console.log('Export button clicked');
        if (exportStatus) exportStatus.textContent = 'Generating SVG...';
        
        // Verify config is available
        if (!window.config) {
          console.error('Config not found');
          if (exportStatus) exportStatus.textContent = 'Error: Configuration not found';
          return;
        }

        const quality = exportQuality ? exportQuality.value : 'standard';
        console.log('Export quality:', quality);
        
        this.exportTreeAsSVG(quality)
          .then(() => {
            console.log('SVG export completed successfully');
            if (exportStatus) {
              exportStatus.textContent = 'SVG exported successfully!';
              setTimeout(() => {
                exportStatus.textContent = '';
              }, 3000);
            }
          })
          .catch(error => {
            console.error('Error exporting SVG:', error);
            if (exportStatus) {
              exportStatus.textContent = 'Error exporting SVG: ' + error.message;
              setTimeout(() => {
                exportStatus.textContent = '';
              }, 3000);
            }
          });
      });
      console.log('Export button event listener added');
    } else {
      console.error('Export button not found in DOM');
    }
  }

  async exportTreeAsSVG(quality = 'standard') {
    console.log('Starting SVG export with quality:', quality);
    try {
      // Create SVG element
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      console.log('SVG element created');
      
      // Set SVG attributes based on quality
      const scale = quality === 'high' ? 2 : 1;
      const width = window.innerWidth * scale;
      const height = window.innerHeight * scale;
      
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      console.log('SVG attributes set:', { width, height, scale });
      
      // Add metadata
      const metadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
      metadata.textContent = JSON.stringify({
        title: 'Boxcurve Tree',
        creator: 'Boxcurve Tree Generator',
        date: new Date().toISOString(),
        config: window.config
      });
      svg.appendChild(metadata);
      console.log('Metadata added');
      
      // Create definitions for gradients
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      
      // Add base gradient
      const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      gradient.id = 'treeGradient';
      gradient.setAttribute('gradientTransform', 'rotate(90)');
      
      const stops = [
        { offset: '0%', color: rgbToHex(window.config.baseColor) },
        { offset: '100%', color: rgbToHex(window.config.brandColor) }
      ];
      
      stops.forEach(stop => {
        const stopElement = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stopElement.setAttribute('offset', stop.offset);
        stopElement.setAttribute('stop-color', stop.color);
        gradient.appendChild(stopElement);
      });
      
      defs.appendChild(gradient);
      svg.appendChild(defs);
      console.log('Gradient definitions added');
      
      // Create main group for the tree with current transformations
      const mainGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      
      // Apply center position transformation (exactly like in q5 sketch)
      mainGroup.setAttribute('transform', `translate(${width/2} ${height/2})`);
      
      // Apply position offsets based on config (matching q5Sketch.js)
      const xPos = this.mapValue(window.config.xPosition, 0, 100, -width/2, width/2);
      const yPos = this.mapValue(window.config.yPosition, 0, 100, -height/2, height/2);
      
      // Apply 3D transformations in the correct order
      const transformStr = `${mainGroup.getAttribute('transform')} 
                       translate(${xPos} ${yPos}) 
                       rotateX(${window.config.rotationX}) 
                       rotateY(${window.config.rotationY}) 
                       rotate(${window.config.rotationZ})`;
      mainGroup.setAttribute('transform', transformStr);
      console.log('Applied transformations:', transformStr);
      
      // Get the tree depth to use - directly from q5's currentDepth variable if available
      const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) 
        || (window.config && window.config.startDepth) || 3;
      console.log('Using tree depth for export:', currentDepth);
      
      // Generate tree structure with 3D
      console.log('Generating tree structure with size:', window.config.startingSize * scale);
      const treeGroup = this.generateTree3DSVG(0, 0, window.config.startingSize * scale);
      mainGroup.appendChild(treeGroup);
      
      // Add a debug square to ensure something is visible
      const debugSquare = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      debugSquare.setAttribute('x', -100);
      debugSquare.setAttribute('y', -100);
      debugSquare.setAttribute('width', 200);
      debugSquare.setAttribute('height', 200);
      debugSquare.setAttribute('fill', 'none');
      debugSquare.setAttribute('stroke', rgbToHex(window.config.brandColor));
      debugSquare.setAttribute('stroke-width', '2');
      treeGroup.appendChild(debugSquare);
      
      // Add current config parameters as text for debugging
      const debugText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      debugText.setAttribute('x', -90);
      debugText.setAttribute('y', 150);
      debugText.setAttribute('fill', rgbToHex(window.config.brandColor));
      debugText.setAttribute('font-family', 'Arial');
      debugText.setAttribute('font-size', '12');
      debugText.textContent = `Depth: ${currentDepth}, Size: ${window.config.startingSize}`;
      treeGroup.appendChild(debugText);
      
      svg.appendChild(mainGroup);
      
      // Convert SVG to string
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      console.log('SVG serialized, length:', svgString.length);
      
      // Create blob and download
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'boxcurve-tree.svg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('SVG download initiated');
    } catch (error) {
      console.error('Error in SVG export:', error);
      throw new Error(`SVG export failed: ${error.message}`);
    }
  }

  // Helper function to map values (like p5's map function)
  mapValue(value, start1, stop1, start2, stop2) {
    return start2 + (stop2 - start2) * ((value - start1) / (stop1 - start1));
  }

  // New tree generation method that matches the q5 approach
  generateTree3DSVG(x, y, size, depth = 0) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    if (depth >= window.config.maxDepth) return group;
    
    // Translate to the starting position
    group.setAttribute('transform', `translate(${x} ${y})`);
    
    // Get current depth from config like q5Sketch does
    const maxDrawDepth = typeof window.currentDepth !== 'undefined' ? 
      window.currentDepth : 
      (window.config.currentDepth || window.config.maxDepth);
    
    console.log('SVG Export using depth:', maxDrawDepth);
    
    // Create a test square as the first element (always visible)
    const testSquare = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    testSquare.setAttribute('x', -size/2);
    testSquare.setAttribute('y', -size/2);
    testSquare.setAttribute('width', size);
    testSquare.setAttribute('height', size);
    testSquare.setAttribute('fill', 'none');
    testSquare.setAttribute('stroke', rgbToHex(window.config.brandColor));
    testSquare.setAttribute('stroke-width', Math.max(1, window.config.strokeWeight || 1));
    group.appendChild(testSquare);
    
    const p1 = [-size / 2, -size / 2]; // Top-left
    const p2 = [size / 2, -size / 2];  // Top-right
    
    // Generate the tree recursively with 3D coordinates
    this.generateTreeRecursive(group, [p1, p2], 0, maxDrawDepth, 0);
    
    return group;
  }
  
  generateTreeRecursive(parentGroup, coordSet, depth, maxDepth, scrollProgress) {
    if (depth >= maxDepth) return;
    
    const p1 = coordSet[0];
    const p2 = coordSet[1];
    
    // Draw the cube (square in SVG)
    const cubeCoordSet = this.drawCube3DSVG(parentGroup, p1, p2, depth, scrollProgress);
    
    // Calculate next squares size
    const size = Math.sqrt(
      Math.pow(p1[0] - p2[0], 2) + 
      Math.pow(p1[1] - p2[1], 2)
    );
    const nextSize = size * window.config.scaleFactor;
    
    // Draw the triangle for branch connection (uses the same math as q5Sketch.js)
    const triangleCoordSets = this.calculateTrianglePoints(cubeCoordSet[0], cubeCoordSet[1], depth, window.config.branchAngle, false);
    
    // Continue with recursion for next branches
    for (let nextCoordSet of triangleCoordSets) {
      this.generateTreeRecursive(parentGroup, nextCoordSet, depth + 1, maxDepth, scrollProgress);
    }
  }
  
  drawCube3DSVG(parentGroup, p1, p2, depth, scrollProgress) {
    // Calculate the other two points of the square (in 3D)
    const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
    const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
    
    const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
    const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
    
    // Create the square shape
    const square = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    
    // Convert points to path
    const d = `M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} L ${p4[0]} ${p4[1]} Z`;
    square.setAttribute('d', d);
    
    // Apply lighting effect if enabled
    let shadeFactor = 1.0;
    
    if (window.config.enableLighting) {
      // Convert light angles to radians
      const lightX = (window.config.lightAngleX * Math.PI) / 180;
      const lightY = (window.config.lightAngleY * Math.PI) / 180;
      
      // Calculate light direction vector (simplified)
      const lightDirX = Math.cos(lightY) * Math.sin(lightX);
      const lightDirY = Math.sin(lightY);
      const lightDirZ = Math.cos(lightY) * Math.cos(lightX);
      
      // We'll use a simple directional lighting model
      // The face normal is just (0, 0, 1) for the front face
      const dotProduct = lightDirZ; // Simplified dot product for front face
      
      // Map the dot product to shade
      const lightIntensityFactor = window.config.lightIntensity / 100;
      shadeFactor = 0.3 + 0.7 * Math.max(0, dotProduct) * lightIntensityFactor;
    }
    
    // Apply styles based on config
    if (window.config.fillType === 'gradient') {
      square.setAttribute('fill', 'url(#treeGradient)');
    } else if (window.config.fillType === 'solid') {
      const color = depth === 0 ? window.config.baseColor : window.config.brandColor;
      // Apply shadeFactor to the color
      const shadedColor = [
        Math.round(color[0] * shadeFactor),
        Math.round(color[1] * shadeFactor),
        Math.round(color[2] * shadeFactor)
      ];
      square.setAttribute('fill', rgbToHex(shadedColor));
    } else {
      square.setAttribute('fill', 'none');
    }
    
    if (window.config.fillType === 'outline' || window.config.strokeWeight > 0) {
      square.setAttribute('stroke', rgbToHex(window.config.brandColor));
      square.setAttribute('stroke-width', window.config.strokeWeight);
    }
    
    parentGroup.appendChild(square);
    
    return [p3, p4];
  }
  
  calculateTrianglePoints(p1, p2, depth, angle, mirror) {
    // Convert angle to radians
    let angle1 = Math.PI * ((90 - angle) / 180);
    let angle2 = Math.PI * (angle / 180);
    
    if (mirror) {
      [angle1, angle2] = [angle2, angle1];
    }
    
    const angle3 = Math.PI - angle1 - angle2;
    
    // Calculate vectors and lengths
    const p1_to_p2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const length_p1_to_p2 = Math.sqrt(p1_to_p2[0] * p1_to_p2[0] + p1_to_p2[1] * p1_to_p2[1]);
    const length_p1_to_p3 = length_p1_to_p2 * Math.sin(angle2) / Math.sin(angle3);
    
    const x = p1_to_p2[0];
    const y = p1_to_p2[1];
    
    // Calculate third point using the equations
    const equation_1 = p1[0] * x + p1[1] * y + length_p1_to_p3 * length_p1_to_p2 * Math.cos(angle1);
    const equation_2 = p2[1] * x - p2[0] * y + length_p1_to_p3 * length_p1_to_p2 * Math.sin(angle1);
    
    const factor = 1 / (length_p1_to_p2 * length_p1_to_p2);
    const x3 = factor * (x * equation_1 - y * equation_2);
    const y3 = factor * (y * equation_1 + x * equation_2);
    
    const p3 = [x3, y3];
    
    // Return the coordinates for the next branches
    return [[p3, p1], [p2, p3]];
  }

  // Keep original methods for backward compatibility
  calculateSquarePoints(x, y, size) {
    const halfSize = size / 2;
    return [
      { x: x - halfSize, y: y - halfSize }, // top-left
      { x: x + halfSize, y: y - halfSize }, // top-right
      { x: x + halfSize, y: y + halfSize }, // bottom-right
      { x: x - halfSize, y: y + halfSize }  // bottom-left
    ];
  }
  
  calculateBranchPoints(points, angle) {
    const branches = [];
    const angleRad = (angle * Math.PI) / 180;
    
    // Calculate branch points and angles
    const p1 = points[0];
    const p2 = points[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    
    // Left branch
    branches.push({
      x: p1.x + length * Math.cos(angleRad),
      y: p1.y + length * Math.sin(angleRad),
      angle: angle
    });
    
    // Right branch
    branches.push({
      x: p2.x + length * Math.cos(-angleRad),
      y: p2.y + length * Math.sin(-angleRad),
      angle: -angle
    });
    
    return branches;
  }
  
  pointsToPath(points) {
    return `M ${points[0].x} ${points[0].y} ` +
           `L ${points[1].x} ${points[1].y} ` +
           `L ${points[2].x} ${points[2].y} ` +
           `L ${points[3].x} ${points[3].y} Z`;
  }
  
  generateTreeSVG(x, y, size, depth = 0) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    if (depth >= window.config.maxDepth) return group;
    
    // Calculate points for the current square
    const points = this.calculateSquarePoints(x, y, size);
    
    // Create and style the square
    const square = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    square.setAttribute('d', this.pointsToPath(points));
    
    // Apply styles based on config
    if (window.config.fillType === 'gradient') {
      square.setAttribute('fill', 'url(#treeGradient)');
    } else if (window.config.fillType === 'solid') {
      square.setAttribute('fill', rgbToHex(depth === 0 ? window.config.baseColor : window.config.brandColor));
    } else {
      square.setAttribute('fill', 'none');
    }
    
    if (window.config.fillType === 'outline' || window.config.strokeWeight > 0) {
      square.setAttribute('stroke', rgbToHex(window.config.brandColor));
      square.setAttribute('stroke-width', window.config.strokeWeight);
    }
    
    group.appendChild(square);
    
    // Calculate and generate branches
    const nextSize = size * window.config.scaleFactor;
    const angle = window.config.branchAngle;
    const branchPoints = this.calculateBranchPoints(points, angle);
    
    branchPoints.forEach(branch => {
      const branchGroup = this.generateTreeSVG(
        branch.x,
        branch.y,
        nextSize,
        depth + 1
      );
      
      // Apply rotation to branch
      branchGroup.setAttribute(
        'transform',
        `rotate(${branch.angle} ${branch.x} ${branch.y})`
      );
      
      group.appendChild(branchGroup);
    });
    
    return group;
  }
}

// Create and export a singleton instance
window.svgExporter = new SVGExporter(); 