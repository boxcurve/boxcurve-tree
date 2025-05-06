# Azure Front Door Setup for fractal.boxcurve.com

This document provides information about the Azure Front Door configuration for the fractal.boxcurve.com subdomain.

## Current Status

Based on Azure CLI checks, the following issues were identified:

1. **Front Door Resources Exist but Not Fully Deployed**:
   - Front Door Endpoint: `bx-frontdoor-fractal` (Status: NotStarted)
   - Front Door Route: `bx-frontdoor-fractal-route` (Status: NotStarted)
   - Origin Group: `bx-frontdoor-fractal-origin-group` (Status: NotStarted)
   - Custom Domain: `bx-frontdoor-fractal-domain` (Validation State: Pending)

2. **DNS Configuration Missing**:
   - No CNAME record existed for `fractal.boxcurve.com`
   - No TXT record for domain validation (`_dnsauth.fractal`)

## Actions Taken

1. **DNS Configuration Updates**:
   - Added CNAME record for `fractal.boxcurve.com` pointing to `bx-frontdoor-fractal-bfevc7eqhuhtd3g3.z03.azurefd.net`
   - Added TXT record for `_dnsauth.fractal` with the validation token from Front Door

## Next Steps

After these changes are deployed, the following should happen:

1. Front Door will validate the domain ownership using the TXT record
2. The custom domain will transition from "Pending" to "Approved"
3. The Front Door resources should move from "NotStarted" to "Succeeded"

## Troubleshooting

If the routing still isn't working after the DNS changes are applied:

1. **Check Deployment Status**:
   ```bash
   az afd endpoint show --name bx-frontdoor-fractal --profile-name bx-frontdoor --resource-group BX-RG-WEB-PRD-WEBSITE-01
   ```

2. **Check Domain Validation Status**:
   ```bash
   az afd custom-domain show --name bx-frontdoor-fractal-domain --profile-name bx-frontdoor --resource-group BX-RG-WEB-PRD-WEBSITE-01
   ```

3. **Verify DNS Propagation**:
   ```bash
   nslookup -type=CNAME fractal.boxcurve.com
   nslookup -type=TXT _dnsauth.fractal.boxcurve.com
   ```

4. **Force Deployment Update**:
   If the status remains "NotStarted" after DNS propagation (which can take up to 24-48 hours), you may need to force an update using Azure CLI:
   ```bash
   az afd endpoint update --name bx-frontdoor-fractal --profile-name bx-frontdoor --resource-group BX-RG-WEB-PRD-WEBSITE-01
   ```

## Notes

- DNS propagation can take up to 24-48 hours
- Azure Front Door domain validation can take several hours after DNS propagation
- The Front Door endpoints must have "Succeeded" deployment status for routing to work properly 