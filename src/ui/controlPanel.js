import { rgbToHex, hexToRgb } from '../utils/helpers.js';

// Control Panel Module
class ControlPanel {
  constructor() {
    this.needsUpdate = false;
    this.setupControlPanelVisibility();
    this.setupControlPanel();
  }

  setupControlPanelVisibility() {
    const controlPanel = document.getElementById('controlPanel');
    const showPanelButton = document.getElementById('showPanel');
    const hidePanelButton = document.getElementById('hidePanel');

    if (showPanelButton) {
      showPanelButton.addEventListener('click', () => {
        if (controlPanel) {
          controlPanel.style.display = 'block';
          showPanelButton.style.display = 'none';
        }
      });
    }

    if (hidePanelButton) {
      hidePanelButton.addEventListener('click', () => {
        if (controlPanel) {
          controlPanel.style.display = 'none';
          showPanelButton.style.display = 'block';
        }
      });
    }
  }

  // Function to load saved preset
  loadSavedPreset() {
    const savedPreset = localStorage.getItem('boxcurveTreePreset');
    if (savedPreset) {
      try {
        const preset = JSON.parse(savedPreset);
        Object.assign(window.config, preset);
        this.updateControlsFromConfig();
      } catch (e) {
        console.error('Error loading saved preset:', e);
      }
    }
  }

  // Function to save current settings as preset
  saveCurrentPreset() {
    try {
      localStorage.setItem('boxcurveTreePreset', JSON.stringify(window.config));
    } catch (e) {
      console.error('Error saving preset:', e);
    }
  }

  // Function to update all control values from config
  updateControlsFromConfig() {
    Object.keys(window.config).forEach(key => {
      const element = document.getElementById(key);
      if (element) {
        if (element.type === 'checkbox') {
          element.checked = window.config[key];
        } else if (element.type === 'color') {
          const color = window.config[key];
          element.value = rgbToHex(color);
        } else {
          element.value = window.config[key];
        }
        
        // Update associated number input and value display if they exist
        const numberElement = document.getElementById(`${key}Number`);
        if (numberElement) {
          numberElement.value = window.config[key];
        }
        
        const valueElement = document.getElementById(`${key}Value`);
        if (valueElement) {
          let displayValue = window.config[key];
          // Add units where appropriate
          if (key.toLowerCase().includes('angle')) {
            displayValue += '°';
          } else if (key.toLowerCase().includes('position') && !key.includes('z')) {
            displayValue += '%';
          }
          valueElement.textContent = displayValue;
        }
      }
    });
  }

  // Function to setup control panel event listeners
  setupControlPanel() {
    // Helper function to update config and trigger redraw
    const updateConfig = (key, value) => {
      window.config[key] = value;
      this.needsUpdate = true;
      this.saveCurrentPreset();
      
      // Dispatch color change event if a color was updated
      if (key === 'baseColor' || key === 'brandColor') {
        console.log('Color updated:', key, value);
        window.dispatchEvent(new Event('colorChanged'));
      }
    };

    // Helper function to handle number inputs
    const setupNumberInput = (id, isInteger = true) => {
      const element = document.getElementById(id);
      const numberElement = document.getElementById(`${id}Number`);
      const valueElement = document.getElementById(`${id}Value`);
      
      if (element && numberElement) {
        // Sync the number input with the range input
        element.addEventListener('input', function() {
          const value = isInteger ? parseInt(this.value) : parseFloat(this.value);
          numberElement.value = value;
          if (valueElement) {
            let displayValue = value;
            if (id.toLowerCase().includes('angle')) {
              displayValue += '°';
            } else if (id.toLowerCase().includes('position') && !id.includes('z')) {
              displayValue += '%';
            }
            valueElement.textContent = displayValue;
          }
          updateConfig(id, value);
        });

        numberElement.addEventListener('input', function() {
          const value = isInteger ? parseInt(this.value) : parseFloat(this.value);
          element.value = value;
          if (valueElement) {
            let displayValue = value;
            if (id.toLowerCase().includes('angle')) {
              displayValue += '°';
            } else if (id.toLowerCase().includes('position') && !id.includes('z')) {
              displayValue += '%';
            }
            valueElement.textContent = displayValue;
          }
          updateConfig(id, value);
        });
      }
    };

    // Helper function to handle checkbox inputs
    const setupCheckbox = (id) => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('change', function() {
          updateConfig(id, this.checked);
        });
      }
    };

    // Helper function to handle color inputs
    const setupColorInput = (id) => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('input', function() {
          const rgb = hexToRgb(this.value);
          if (rgb) {
            updateConfig(id, rgb);
            document.getElementById(`${id}Hex`).textContent = this.value.toUpperCase();
          }
        });
      }
    };

    // Setup all number inputs
    setupNumberInput('maxDepth', true);
    setupNumberInput('startDepth', true);
    setupNumberInput('branchAngle', true);
    setupNumberInput('angleSpeed', false);
    setupNumberInput('scaleFactor', false);
    setupNumberInput('xPosition', true);
    setupNumberInput('yPosition', true);
    setupNumberInput('zPosition', true);
    setupNumberInput('moveSpeed', false);
    setupNumberInput('startingSize', true);
    setupNumberInput('rotationX', true);
    setupNumberInput('rotationY', true);
    setupNumberInput('rotationZ', true);
    setupNumberInput('rotationSpeed', false);
    setupNumberInput('maxZoom', false);
    setupNumberInput('zoomSpeed', false);
    setupNumberInput('growthStart', true);
    setupNumberInput('growthEnd', true);
    setupNumberInput('strokeWeight', true);
    setupNumberInput('pixelDepth', true);
    setupNumberInput('lightAngleX', true);
    setupNumberInput('lightAngleY', true);
    setupNumberInput('lightIntensity', true);

    // Setup all checkboxes
    setupCheckbox('autoAngle');
    setupCheckbox('autoMove');
    setupCheckbox('autoRotate');
    setupCheckbox('autoDepth');
    setupCheckbox('depthByLevel');
    setupCheckbox('enableLighting');

    // Setup color inputs
    setupColorInput('baseColor');
    setupColorInput('brandColor');

    // Setup fill type selector
    const fillTypeSelect = document.getElementById('fillType');
    if (fillTypeSelect) {
      fillTypeSelect.addEventListener('change', function() {
        updateConfig('fillType', this.value);
      });
    }

    // Setup render engine selector
    const renderEngineSelect = document.getElementById('renderEngine');
    if (renderEngineSelect) {
      renderEngineSelect.addEventListener('change', function() {
        const newEngine = this.value;
        console.log('Changing render engine to:', newEngine);
        // Set the new engine in config and localStorage
        updateConfig('renderEngine', newEngine);
        localStorage.setItem('renderEngine', newEngine);
        // Reload page to apply the change
        window.location.reload();
      });
      renderEngineSelect.value = window.config.renderEngine;
    }

    // Setup stroke weight control
    const strokeWeightInput = document.getElementById('strokeWeight');
    const strokeWeightNumber = document.getElementById('strokeWeightNumber');
    const strokeWeightValue = document.getElementById('strokeWeightValue');

    if (strokeWeightInput && strokeWeightNumber && strokeWeightValue) {
      strokeWeightInput.addEventListener('input', function() {
        const value = parseInt(this.value);
        strokeWeightNumber.value = value;
        strokeWeightValue.textContent = value;
        updateConfig('strokeWeight', value);
      });

      strokeWeightNumber.addEventListener('input', function() {
        const value = parseInt(this.value);
        if (value >= 1 && value <= 10) {
          strokeWeightInput.value = value;
          strokeWeightValue.textContent = value;
          updateConfig('strokeWeight', value);
        }
      });
    }

    // Setup preset buttons
    ['preset1', 'preset2', 'preset3'].forEach(presetId => {
      const button = document.getElementById(presetId);
      if (button) {
        button.addEventListener('click', () => {
          const preset = window.presets[presetId] || {};
          if (window.config.renderEngine === '3js') {
            // Exclude rotation and position for 3JS; keep other settings
            const { rotationX, rotationY, rotationZ, xPosition, yPosition, zPosition, ...rest } = preset;
            Object.assign(window.config, rest);
          } else {
            // Full preset for other engines
            Object.assign(window.config, preset);
          }
          this.updateControlsFromConfig();
          this.needsUpdate = true;
        });
      }
    });

    // Initial update of all controls
    this.updateControlsFromConfig();

    // --- Export/Import Settings Buttons ---
    const controlPanel = document.getElementById('controlPanel');
    if (controlPanel) {
      // Export Button
      const exportBtn = document.createElement('button');
      exportBtn.textContent = 'Export Settings';
      exportBtn.className = 'export-settings-btn';
      exportBtn.style.marginTop = '16px';
      exportBtn.onclick = () => {
        const dataStr = JSON.stringify(window.config, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'boxcurve-settings.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };
      controlPanel.appendChild(exportBtn);

      // Import Button and hidden file input
      const importBtn = document.createElement('button');
      importBtn.textContent = 'Import Settings';
      importBtn.className = 'import-settings-btn';
      importBtn.style.marginLeft = '8px';
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.json,application/json';
      fileInput.style.display = 'none';
      importBtn.onclick = () => fileInput.click();
      fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const imported = JSON.parse(evt.target.result);
            if (typeof imported === 'object' && imported !== null) {
              Object.assign(window.config, imported);
              this.updateControlsFromConfig();
              this.needsUpdate = true;
              alert('Settings imported successfully!');
            } else {
              alert('Invalid settings file.');
            }
          } catch (err) {
            alert('Failed to import settings: ' + err.message);
          }
        };
        reader.readAsText(file);
      };
      controlPanel.appendChild(importBtn);
      controlPanel.appendChild(fileInput);
    }

    // Add min/max branch angle controls grouped with Branch Angle
    const branchAngleInput = document.getElementById('branchAngle');
    if (branchAngleInput && !document.getElementById('branchAngleMin')) {
      // Min
      const minLabel = document.createElement('label');
      minLabel.textContent = 'Min:';
      minLabel.style.marginLeft = '8px';
      minLabel.style.fontSize = '0.95em';
      const minInput = document.createElement('input');
      minInput.type = 'range';
      minInput.id = 'branchAngleMin';
      minInput.min = 0;
      minInput.max = 90;
      minInput.value = window.config.branchAngleMin;
      minInput.className = 'control-input';
      minInput.style.width = '80px';
      const minNumber = document.createElement('input');
      minNumber.type = 'number';
      minNumber.id = 'branchAngleMinNumber';
      minNumber.min = 0;
      minNumber.max = 90;
      minNumber.value = window.config.branchAngleMin;
      minNumber.style.width = '48px';
      minNumber.style.marginLeft = '4px';
      const minValue = document.createElement('span');
      minValue.id = 'branchAngleMinValue';
      minValue.textContent = window.config.branchAngleMin + '°';
      // Sync slider and number
      minInput.oninput = function() {
        window.config.branchAngleMin = parseInt(this.value);
        minNumber.value = this.value;
        minValue.textContent = this.value + '°';
        if (window.config.branchAngleMax < window.config.branchAngleMin) {
          window.config.branchAngleMax = window.config.branchAngleMin;
          document.getElementById('branchAngleMax').value = this.value;
          document.getElementById('branchAngleMaxNumber').value = this.value;
          document.getElementById('branchAngleMaxValue').textContent = this.value + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      minNumber.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMin = v;
        minInput.value = v;
        minValue.textContent = v + '°';
        if (window.config.branchAngleMax < window.config.branchAngleMin) {
          window.config.branchAngleMax = window.config.branchAngleMin;
          document.getElementById('branchAngleMax').value = v;
          document.getElementById('branchAngleMaxNumber').value = v;
          document.getElementById('branchAngleMaxValue').textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      minLabel.appendChild(minInput);
      minLabel.appendChild(minNumber);
      minLabel.appendChild(minValue);
      branchAngleInput.parentNode.insertBefore(minLabel, branchAngleInput.nextSibling);
      // Max
      const maxLabel = document.createElement('label');
      maxLabel.textContent = 'Max:';
      maxLabel.style.marginLeft = '8px';
      maxLabel.style.fontSize = '0.95em';
      const maxInput = document.createElement('input');
      maxInput.type = 'range';
      maxInput.id = 'branchAngleMax';
      maxInput.min = 0;
      maxInput.max = 90;
      maxInput.value = window.config.branchAngleMax;
      maxInput.className = 'control-input';
      maxInput.style.width = '80px';
      const maxNumber = document.createElement('input');
      maxNumber.type = 'number';
      maxNumber.id = 'branchAngleMaxNumber';
      maxNumber.min = 0;
      maxNumber.max = 90;
      maxNumber.value = window.config.branchAngleMax;
      maxNumber.style.width = '48px';
      maxNumber.style.marginLeft = '4px';
      const maxValue = document.createElement('span');
      maxValue.id = 'branchAngleMaxValue';
      maxValue.textContent = window.config.branchAngleMax + '°';
      // Sync slider and number
      maxInput.oninput = function() {
        window.config.branchAngleMax = parseInt(this.value);
        maxNumber.value = this.value;
        maxValue.textContent = this.value + '°';
        if (window.config.branchAngleMin > window.config.branchAngleMax) {
          window.config.branchAngleMin = window.config.branchAngleMax;
          document.getElementById('branchAngleMin').value = this.value;
          document.getElementById('branchAngleMinNumber').value = this.value;
          document.getElementById('branchAngleMinValue').textContent = this.value + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      maxNumber.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMax = v;
        maxInput.value = v;
        maxValue.textContent = v + '°';
        if (window.config.branchAngleMin > window.config.branchAngleMax) {
          window.config.branchAngleMin = window.config.branchAngleMax;
          document.getElementById('branchAngleMin').value = v;
          document.getElementById('branchAngleMinNumber').value = v;
          document.getElementById('branchAngleMinValue').textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      maxLabel.appendChild(maxInput);
      maxLabel.appendChild(maxNumber);
      maxLabel.appendChild(maxValue);
      branchAngleInput.parentNode.insertBefore(maxLabel, minLabel.nextSibling);
    }
  }

  // Method to check if an update is needed
  isUpdateNeeded() {
    return this.needsUpdate;
  }

  // Method to reset the update flag
  resetUpdateFlag() {
    this.needsUpdate = false;
  }
}

// Create and export a singleton instance
window.controlPanel = new ControlPanel(); 