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

  // Helper to migrate color strings in config to [r, g, b] arrays
  migrateConfigColors(config) {
    ['baseColor', 'brandColor'].forEach(key => {
      if (typeof config[key] === 'string' && config[key].startsWith('#')) {
        const arr = hexToRgb(config[key]);
        if (arr) config[key] = arr;
      }
    });
  }

  // Function to load saved preset
  loadSavedPreset() {
    const savedPreset = localStorage.getItem('boxcurveTreePreset');
    if (savedPreset) {
      try {
        const preset = JSON.parse(savedPreset);
        migrateConfigColors(preset);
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
    migrateConfigColors(window.config);
    Object.keys(window.config).forEach(key => {
      const element = document.getElementById(key);
      if (element) {
        if (element.type === 'checkbox') {
          element.checked = window.config[key];
        } else if (element.type === 'color') {
          let color = window.config[key];
          if (typeof color === 'string' && color.startsWith('#')) {
            color = hexToRgb(color);
            window.config[key] = color;
          }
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
              migrateConfigColors(imported);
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

    // --- Branch Angle Controls ---
    // Get all relevant elements
    const branchAngleRow = document.getElementById('branchAngleRow');
    const branchAngleInput = document.getElementById('branchAngle');
    const branchAngleNumber = document.getElementById('branchAngleNumber');
    const branchAngleValue = document.getElementById('branchAngleValue');
    const branchAngleMinMaxRow = document.getElementById('branchAngleMinMaxRow');
    const branchAngleMinInput = document.getElementById('branchAngleMin');
    const branchAngleMinNumber = document.getElementById('branchAngleMinNumber');
    const branchAngleMinValue = document.getElementById('branchAngleMinValue');
    const branchAngleMaxInput = document.getElementById('branchAngleMax');
    const branchAngleMaxNumber = document.getElementById('branchAngleMaxNumber');
    const branchAngleMaxValue = document.getElementById('branchAngleMaxValue');
    const autoAngleCheckbox = document.getElementById('autoAngle');

    // Sync main branch angle controls
    if (branchAngleInput && branchAngleNumber && branchAngleValue) {
      const syncBranchAngle = (v) => {
        window.config.branchAngle = v;
        branchAngleInput.value = v;
        branchAngleNumber.value = v;
        branchAngleValue.textContent = v + '°';
        window.controlPanel.needsUpdate = true;
      };
      branchAngleInput.oninput = (e) => syncBranchAngle(parseInt(e.target.value));
      branchAngleNumber.oninput = (e) => syncBranchAngle(parseInt(e.target.value));
    }

    // Sync min/max controls
    function syncMinMaxInputs() {
      // Min
      branchAngleMinInput.value = window.config.branchAngleMin;
      branchAngleMinNumber.value = window.config.branchAngleMin;
      branchAngleMinValue.textContent = window.config.branchAngleMin + '°';
      // Max
      branchAngleMaxInput.value = window.config.branchAngleMax;
      branchAngleMaxNumber.value = window.config.branchAngleMax;
      branchAngleMaxValue.textContent = window.config.branchAngleMax + '°';
    }
    if (branchAngleMinInput && branchAngleMinNumber && branchAngleMinValue && branchAngleMaxInput && branchAngleMaxNumber && branchAngleMaxValue) {
      // Min
      branchAngleMinInput.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMin = v;
        branchAngleMinNumber.value = v;
        branchAngleMinValue.textContent = v + '°';
        if (window.config.branchAngleMax < v) {
          window.config.branchAngleMax = v;
          branchAngleMaxInput.value = v;
          branchAngleMaxNumber.value = v;
          branchAngleMaxValue.textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      branchAngleMinNumber.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMin = v;
        branchAngleMinInput.value = v;
        branchAngleMinValue.textContent = v + '°';
        if (window.config.branchAngleMax < v) {
          window.config.branchAngleMax = v;
          branchAngleMaxInput.value = v;
          branchAngleMaxNumber.value = v;
          branchAngleMaxValue.textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      // Max
      branchAngleMaxInput.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMax = v;
        branchAngleMaxNumber.value = v;
        branchAngleMaxValue.textContent = v + '°';
        if (window.config.branchAngleMin > v) {
          window.config.branchAngleMin = v;
          branchAngleMinInput.value = v;
          branchAngleMinNumber.value = v;
          branchAngleMinValue.textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
      branchAngleMaxNumber.oninput = function() {
        let v = parseInt(this.value);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > 90) v = 90;
        window.config.branchAngleMax = v;
        branchAngleMaxInput.value = v;
        branchAngleMaxValue.textContent = v + '°';
        if (window.config.branchAngleMin > v) {
          window.config.branchAngleMin = v;
          branchAngleMinInput.value = v;
          branchAngleMinNumber.value = v;
          branchAngleMinValue.textContent = v + '°';
        }
        window.controlPanel.needsUpdate = true;
      };
    }

    // Show/hide min/max controls based on autoAngle
    if (autoAngleCheckbox && branchAngleMinMaxRow) {
      function updateMinMaxVisibility() {
        branchAngleMinMaxRow.style.display = autoAngleCheckbox.checked ? 'flex' : 'none';
      }
      autoAngleCheckbox.addEventListener('change', updateMinMaxVisibility);
      updateMinMaxVisibility();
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