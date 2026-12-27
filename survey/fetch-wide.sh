#!/usr/bin/env bash
set -euo pipefail
mkdir -p survey/input
cd survey/input
curl -fsSL 'https://api.openstreetmap.org/api/0.6/map?bbox=0.855,51.139,0.888,51.159' -o wider.osm
curl -fsSLO https://cdn.proj.org/uk_os_OSTN15_NTv2_OSGBtoETRS.tif
get_grid(){
  curl -fsSL "https://environment.data.gov.uk/spatialdata/$2/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=$3&subset=E(599860,602030)&subset=N(141740,143900)&format=image%2Ftiff" -o "wide$1.tif"
}
get_grid dsm lidar-composite-digital-surface-model-last-return-dsm-1m 9ba4d5ac-d596-445a-9056-dae3ddec0178__Lidar_Composite_Elevation_LZ_DSM_1m
get_grid dtm lidar-composite-digital-terrain-model-dtm-1m 13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m
