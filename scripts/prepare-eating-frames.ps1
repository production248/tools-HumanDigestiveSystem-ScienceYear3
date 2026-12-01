# Rebuild twenty action frames without changing crop canvases or offsets.
# Original JPEGs, frame order and jump height remain defined by the mask config.
$ErrorActionPreference='Stop'
& (Join-Path $PSScriptRoot 'repair-eating-mattes.ps1') -Only Frames
