// 3D Vector/Matrix Math Utilities (at top of file, outside class)
function vec3(x, y, z) { return [x, y, z]; }
function add3(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function sub3(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function scale3(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function dot3(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function cross3(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function length3(a) { return Math.sqrt(dot3(a,a)); }
function normalize3(a) { let l=length3(a); return l===0?a:scale3(a,1/l); }
function rotateX(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; }
function rotateY(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; }
function rotateZ(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c-v[1]*s, v[0]*s+v[1]*c, v[2]]; }
function project3Dto2D(v, width, height, fov=60, cameraZ=null) {
  // Match p5.js WEBGL default cameraZ
  let fovRad = fov * Math.PI / 180;
  if (cameraZ === null) cameraZ = (height/2) / Math.tan(fovRad/2);
  let scale = (height/2) / Math.tan(fovRad/2);
  let z = v[2] + cameraZ;
  if (z === 0) z = 0.0001;
  return [ width/2 + v[0]*scale/z, height/2 - v[1]*scale/z ];
}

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
      const scale = quality === 'high' ? 2 : 1;
      const width = window.innerWidth * scale;
      const height = window.innerHeight * scale;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      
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
      
      // --- 3D transform parameters from config ---
      const xPos = this.mapValue(window.config.xPosition, 0, 100, 0, 0); // handled in 3D
      const yPos = this.mapValue(window.config.yPosition, 0, 100, 0, 0);
      const zPos = window.config.zPosition || 0;
      const zoomFactor = window.config.zoomFactor || 1.0;
      const rotX = (window.config.rotationX || 0) * Math.PI/180;
      const rotY = (window.config.rotationY || 0) * Math.PI/180;
      const rotZ = (window.config.rotationZ || 0) * Math.PI/180;
      // --- Tree root points (in 3D) ---
      const size = window.config.startingSize * scale;
      const p1 = vec3(-size/2, -size/2, 0);
      const p2 = vec3(size/2, -size/2, 0);
      // --- SVG group for tree ---
      const treeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      // --- Recursive tree drawing ---
      const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) 
        || (window.config && window.config.startDepth) || 3;
      this.generateTree3DRecursiveSVG(treeGroup, [p1, p2], 0, currentDepth, width, height, xPos, yPos, zPos, rotX, rotY, rotZ, zoomFactor);
      svg.appendChild(treeGroup);
      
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

  // --- Recursive 3D tree drawing for SVG ---
  generateTree3DRecursiveSVG(parentGroup, coordSet, depth, maxDepth, width, height, xPos, yPos, zPos, rotX, rotY, rotZ, zoomFactor) {
    if (depth >= maxDepth) return;
    const p1 = coordSet[0];
    const p2 = coordSet[1];
    // Calculate the direction and perpendicular vectors in 3D
    const dir = normalize3(sub3(p2, p1));
    const size = length3(sub3(p2, p1));
    // Perpendicular in XY plane (for 2D, but for 3D, use Z axis as up)
    const up = [0, 0, 1];
    let perp = cross3(dir, up);
    if (length3(perp) === 0) perp = [1, 0, 0]; // fallback if dir is Z axis
    perp = normalize3(perp);
    // Four corners of the square in 3D
    const p3 = add3(p2, scale3(perp, size));
    const p4 = add3(p1, scale3(perp, size));
    // Transform all points
    const points3D = [p1, p2, p3, p4].map(pt => {
      let v = pt;
      v = add3(v, [xPos, yPos, zPos]);
      v = scale3(v, zoomFactor);
      v = rotateX(v, rotX);
      v = rotateY(v, rotY);
      v = rotateZ(v, rotZ);
      return v;
    });
    // Project to 2D
    const points2D = points3D.map(pt => project3Dto2D(pt, width, height));
    // Draw SVG path for the square
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${points2D[0][0]},${points2D[0][1]} L ${points2D[1][0]},${points2D[1][1]} L ${points2D[2][0]},${points2D[2][1]} L ${points2D[3][0]},${points2D[3][1]} Z`);
    const style = this.getStyleSVG(depth, 0);
    this.applyStyles(path, style, 1.0);
    parentGroup.appendChild(path);
    // (Optional) Debug: draw circles at corners
    /*
    for (const pt of points2D) {
      const circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circ.setAttribute('cx', pt[0]);
      circ.setAttribute('cy', pt[1]);
      circ.setAttribute('r', 2);
      circ.setAttribute('fill', '#00f');
      parentGroup.appendChild(circ);
    }
    */
    // Recursively draw branches
    const nextSize = size * window.config.scaleFactor;
    // Calculate next branch bases in 3D
    const triangleCoordSets = this.calculateTrianglePoints3D(p3, p4, depth, window.config.branchAngle, false, nextSize);
    for (let nextCoordSet of triangleCoordSets) {
      // nextCoordSet: [newP1, newP2] in 3D, must be spaced by nextSize along the new direction
      const newDir = normalize3(sub3(nextCoordSet[1], nextCoordSet[0]));
      const newPerp = normalize3(cross3(newDir, up));
      const newP1 = nextCoordSet[0];
      const newP2 = nextCoordSet[1];
      // The new square will be constructed from newP1, newP2, and their perp
      this.generateTree3DRecursiveSVG(parentGroup, [newP1, newP2], depth + 1, maxDepth, width, height, xPos, yPos, zPos, rotX, rotY, rotZ, zoomFactor);
    }
  }

  calculateTrianglePoints3D(p1, p2, depth, angle, mirror, nextSize) {
    let angle1 = Math.PI * ((90 - angle) / 180);
    let angle2 = Math.PI * (angle / 180);
    if (mirror) [angle1, angle2] = [angle2, angle1];
    const angle3 = Math.PI - angle1 - angle2;
    const p1_to_p2 = sub3(p2, p1);
    const length_p1_to_p2 = length3(p1_to_p2);
    const length_p1_to_p3 = length_p1_to_p2 * Math.sin(angle2) / Math.sin(angle3);
    const perp = normalize3([-p1_to_p2[1], p1_to_p2[0], 0]);
    const p3 = add3(p1, add3(scale3(normalize3(p1_to_p2), Math.cos(angle1)*length_p1_to_p3), scale3(perp, Math.sin(angle1)*length_p1_to_p3)));
    return [ [p3, p1], [p2, p3] ];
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