# Rebuild the five original-image cutouts and their existing thumbnails/layers.
# Curated full-resolution foreground masks preserve internal gaps and materials.
$ErrorActionPreference='Stop'
& (Join-Path $PSScriptRoot 'repair-eating-mattes.ps1') -Only Static
