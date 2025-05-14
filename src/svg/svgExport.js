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
      
      // Use more precise transformation matching the p5/q5 sketch
      // First center the tree in the SVG
      mainGroup.setAttribute('transform', `translate(${width/2} ${height/2})`);
      
      // Apply position offsets based on config 
      const xPos = this.mapValue(window.config.xPosition, 0, 100, -width/2, width/2);
      const yPos = this.mapValue(window.config.yPosition, 0, 100, -height/2, height/2);
      
      // Apply zoom factor if available
      const zoomFactor = window.config.zoomFactor || 1.0;
      
      // Apply 3D transformations in the EXACT same order as in the p5/q5 sketch
      // This is critical for matching the on-screen view
      const transformStr = `
        translate(${xPos}, ${yPos})
        scale(${zoomFactor})
        rotateX(${window.config.rotationX}deg)
        rotateY(${window.config.rotationY}deg)
        rotate(${window.config.rotationZ}deg)
      `;
      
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
    
    // Special handling for the trunk (depth=0)
    if (depth === 0) {
      // Draw the trunk (initial square) at the center
      const trunkSize = size;
      const halfSize = trunkSize / 2;
      const trunkGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      
      // Create a clean, simple trunk with proper dimensions
      // Just use a single rectangle for the trunk with the correct proportions
      const trunk = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      trunk.setAttribute('x', -halfSize);
      trunk.setAttribute('y', -halfSize);
      trunk.setAttribute('width', size);
      trunk.setAttribute('height', size * 3); // Make the trunk taller with proper ratio
      
      // Get the trunk style
      const trunkStyle = this.getStyleSVG(0, 0);
      if (trunkStyle.fill) {
        trunk.setAttribute('fill', rgbToHex(trunkStyle.fill));
      } else {
        trunk.setAttribute('fill', 'none');
      }
      
      if (trunkStyle.outline) {
        trunk.setAttribute('stroke', rgbToHex(trunkStyle.outline));
        trunk.setAttribute('stroke-width', window.config.strokeWeight);
      } else {
        trunk.setAttribute('stroke', 'none');
      }
      
      trunkGroup.appendChild(trunk);
      group.appendChild(trunkGroup);
      
      // Now generate the branches starting from the top edge of the trunk
      const p1 = [-halfSize, -halfSize]; 
      const p2 = [halfSize, -halfSize];
      
      this.generateTreeRecursive(group, [p1, p2], 1, maxDrawDepth, 0);
    } else {
      // For branches (depth > 0), start normal generation
      const p1 = [-size / 2, -size / 2]; // Top-left
      const p2 = [size / 2, -size / 2];  // Top-right
      
      // Generate the tree recursively with 3D coordinates
      this.generateTreeRecursive(group, [p1, p2], depth, maxDrawDepth, 0);
    }
    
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
    
    // Calculate depth for 3D rendering
    let actualDepth = window.config.pixelDepth;
    
    // Vary depth by level if enabled
    if (window.config.depthByLevel) {
      actualDepth = window.config.pixelDepth * (1.0 - (depth / window.config.maxDepth) * 0.5);
    }
    
    // Scale depth based on size for consistent appearance
    const size = Math.sqrt(Math.pow(p2[0] - p1[0], 2) + Math.pow(p2[1] - p1[1], 2));
    const scaledDepth = actualDepth * (size / 100); // Scale based on size
    
    // Calculate lighting effect if enabled
    let shadeFactor = 1.0;
    let sideShadeFactor = 0.85; // Make sides slightly darker
    let topShadeFactor = 0.9;  // Top slightly darker
    let backShadeFactor = 0.7; // Back face darker
    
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
      
      // Adjust other shade factors based on main shade factor
      sideShadeFactor *= shadeFactor;
      topShadeFactor *= shadeFactor;
      backShadeFactor *= shadeFactor;
    }
    
    // Get style based on settings
    const style = this.getStyleSVG(depth, scrollProgress);
    
    // Create group for the cube to hold all faces
    const cubeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    // Only draw front and back faces if not using sidewalls style
    if (style.fillType !== 'sidewalls') {
      // Front face
      const frontFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const frontPath = `M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} L ${p4[0]} ${p4[1]} Z`;
      frontFace.setAttribute('d', frontPath);
      
      // Apply styles to front face
      this.applyStyles(frontFace, style, shadeFactor);
      cubeGroup.appendChild(frontFace);
    }
    
    // Apply correct visual 3D effect
    if (actualDepth > 0) {
      // Use offset for 3D depth effect - simulating perspective
      const depthOffset = scaledDepth * 0.5; // Half of the actual depth
      
      // Left face - correct coordinates for proper 3D appearance
      const leftFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const leftPath = `M ${p1[0]} ${p1[1]} L ${p4[0]} ${p4[1]} L ${p4[0] + depthOffset} ${p4[1] + scaledDepth} L ${p1[0] + depthOffset} ${p1[1] + scaledDepth} Z`;
      leftFace.setAttribute('d', leftPath);
      this.applyStyles(leftFace, style, sideShadeFactor);
      cubeGroup.appendChild(leftFace);
      
      // Right face - correct coordinates for proper 3D appearance
      const rightFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const rightPath = `M ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} L ${p3[0] + depthOffset} ${p3[1] + scaledDepth} L ${p2[0] + depthOffset} ${p2[1] + scaledDepth} Z`;
      rightFace.setAttribute('d', rightPath);
      this.applyStyles(rightFace, style, sideShadeFactor);
      cubeGroup.appendChild(rightFace);
      
      // Top face - correct coordinates for proper 3D appearance
      const topFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const topPath = `M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p2[0] + depthOffset} ${p2[1] + scaledDepth} L ${p1[0] + depthOffset} ${p1[1] + scaledDepth} Z`;
      topFace.setAttribute('d', topPath);
      this.applyStyles(topFace, style, topShadeFactor);
      cubeGroup.appendChild(topFace);
      
      // Bottom face - correct coordinates for proper 3D appearance
      const bottomFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const bottomPath = `M ${p4[0]} ${p4[1]} L ${p3[0]} ${p3[1]} L ${p3[0] + depthOffset} ${p3[1] + scaledDepth} L ${p4[0] + depthOffset} ${p4[1] + scaledDepth} Z`;
      bottomFace.setAttribute('d', bottomPath);
      this.applyStyles(bottomFace, style, sideShadeFactor);
      cubeGroup.appendChild(bottomFace);
      
      // Only draw back face if not using sidewalls style
      if (style.fillType !== 'sidewalls') {
        // Back face - correct coordinates for proper 3D appearance
        const backFace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const backPath = `M ${p1[0] + depthOffset} ${p1[1] + scaledDepth} L ${p2[0] + depthOffset} ${p2[1] + scaledDepth} L ${p3[0] + depthOffset} ${p3[1] + scaledDepth} L ${p4[0] + depthOffset} ${p4[1] + scaledDepth} Z`;
        backFace.setAttribute('d', backPath);
        
        // Back face gets darker shading
        this.applyStyles(backFace, style, backShadeFactor);
        cubeGroup.appendChild(backFace);
      }
    }
    
    parentGroup.appendChild(cubeGroup);
    
    return [p3, p4];
  }

  // Helper function to apply styles consistently
  applyStyles(element, style, shadeFactor) {
    // Apply fill
    if (style.fill) {
      // Apply shade factor to the color
      const shadedColor = [
        Math.round(style.fill[0] * shadeFactor),
        Math.round(style.fill[1] * shadeFactor),
        Math.round(style.fill[2] * shadeFactor)
      ];
      element.setAttribute('fill', rgbToHex(shadedColor));
    } else {
      element.setAttribute('fill', 'none');
    }
    
    // Apply stroke
    if (style.outline) {
      if (style.outline.length > 3) {
        // Handle opacity
        const strokeColor = rgbToHex([style.outline[0], style.outline[1], style.outline[2]]);
        element.setAttribute('stroke', strokeColor);
        element.setAttribute('stroke-opacity', style.outline[3] / 255);
      } else {
        element.setAttribute('stroke', rgbToHex(style.outline));
      }
      element.setAttribute('stroke-width', window.config.strokeWeight);
    } else {
      element.setAttribute('stroke', 'none');
    }
  }

  // Get style based on depth and settings (mimics p5Sketch's getStyle)
  getStyleSVG(depth, scrollProgress) {
    // Determine color based on depth and settings
    let fillColor, outlineColor;
    
    switch(window.config.fillType) {
      case 'outline':
        // Just outlines, no fill
        fillColor = null;
        outlineColor = window.config.brandColor;
        break;
        
      case 'solid':
        // Solid fill based on depth
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        outlineColor = null;
        break;
        
      case 'sidewalls':
        // Side walls only - use fill color but no outline for faces
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        outlineColor = window.config.brandColor; // Still need outline for the edges
        break;
        
      case 'gradient':
      default:
        // Gradient fill based on depth
        if (window.config.intermediateColors && window.config.intermediateColors.length > 0) {
          const colorIndex = this.constrain(
            this.mapValue(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 
            0, 
            window.config.intermediateColors.length - 1
          );
          const lowerIndex = Math.floor(colorIndex);
          const upperIndex = Math.ceil(colorIndex);
          const blendFactor = colorIndex - lowerIndex;
          
          if (lowerIndex === upperIndex) {
            fillColor = window.config.intermediateColors[lowerIndex];
          } else {
            // Blend between colors
            fillColor = [
              this.lerp(window.config.intermediateColors[lowerIndex][0], window.config.intermediateColors[upperIndex][0], blendFactor),
              this.lerp(window.config.intermediateColors[lowerIndex][1], window.config.intermediateColors[upperIndex][1], blendFactor),
              this.lerp(window.config.intermediateColors[lowerIndex][2], window.config.intermediateColors[upperIndex][2], blendFactor)
            ];
          }
        } else {
          // Fallback if intermediate colors aren't available
          fillColor = window.config.brandColor;
        }
        
        // Progressively remove outline as we scroll
        const outlineOpacity = this.mapValue(scrollProgress, 0.3, 0.7, 255, 0);
        outlineColor = (outlineOpacity > 0) ? [...window.config.brandColor, outlineOpacity] : null;
        break;
    }
    
    return {
      fill: fillColor,
      outline: outlineColor,
      fillType: window.config.fillType
    };
  }

  // Helper math functions
  constrain(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
  
  lerp(start, end, amt) {
    return start + (end - start) * amt;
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