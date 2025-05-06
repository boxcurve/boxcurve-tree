# Fractal App Deployment

This document outlines the deployment process for the Boxcurve Fractal application.

## Overview

The Fractal app is a simple HTML/JavaScript application that is deployed to an Azure Static Web App via Azure DevOps Pipelines.

## Important Configuration Files

- **azure-pipelines.yml**: Defines the CI/CD process
- **staticwebapp.config.json**: Configures the static web app routing and settings
- **.staticwebapp.yml**: Specifies deployment settings for Azure Static Web Apps
- **package.json**: Contains a minimal build script to satisfy the pipeline requirements

## Deployment Process

1. Code is pushed to one of the following branches:
   - `main`: Deploys to the production environment (default)
   - `stage`: Deploys to the staging environment
   - `dev`: Deploys to the development environment

2. The Azure DevOps pipeline:
   - Gets the deployment token for the Static Web App
   - Creates or verifies environment existence (especially for dev environment)
   - Deploys the app to the appropriate environment using the `.staticwebapp.yml` configuration
   - Validates the deployment
   - Purges the Azure Front Door cache

## Infrastructure

The app is hosted on:
- Azure Static Web App: `boxcurvefractal`
- Custom domain: `fractal.boxcurve.com`
- Front Door endpoint: `bx-frontdoor-fractal`

## Special Considerations

This is a static HTML/JS application that doesn't require a build step. We've configured it to skip the build in three ways:
1. The pipeline has `skip_app_build: true` parameter
2. The pipeline provides an explicit `app_build_command` that does nothing
3. The `.staticwebapp.yml` file specifies `skip_app_build: true`

## Content Security Policy Configuration

The application requires the following scripts to be allowed in the Content Security Policy:
- `https://cdn.jsdelivr.net` - For general dependencies
- `https://cdnjs.cloudflare.com` - For p5.js library
- `https://q5js.org` - For q5.js library

If you encounter script loading errors in the browser console, check the CSP in `staticwebapp.config.json` to ensure all required domains are included in the `script-src` directive.

## Troubleshooting

If deployment fails:
1. Check that the Static Web App exists and has the correct name (`boxcurvefractal`)
2. Verify the resource group is correct (`BX-RG-WEB-PRD-WEBSITE-01`)
3. Ensure the Azure service connection has the right permissions
4. Verify the directory structure - app_location is set to '.' (current directory)

If the site loads but doesn't function correctly:
1. Check the browser console for CSP (Content Security Policy) errors
2. Make sure all required external domains are allowed in the CSP configuration
3. Verify that all necessary files are being deployed properly 