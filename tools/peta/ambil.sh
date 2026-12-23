#!/bin/bash
# Mengambil data mentah pemanggang peta. Pakai: tools/peta/ambil.sh <folder-data>
set -e; mkdir -p "$1/tiles" "$1/hujan"; cd "$1"
for n in admin_0_countries admin_1_states_provinces; do T="$T cultural/ne_10m_$n"; done
for n in populated_places railroads roads; do T="$T cultural/ne_10m_$n"; done
for n in land minor_islands lakes lakes_europe rivers_europe rivers_lake_centerlines; do T="$T physical/ne_10m_$n"; done
for t in $T; do n=$(basename $t); [ -s $n/$n.shp ] || { curl -sS --fail --retry 3 -o $n.zip https://naciscdn.org/naturalearth/10m/$t.zip; unzip -qo $n.zip -d $n; }; done
# elevasi terrarium z6: Eropa x 21-47 y 11-27, Asia x 42-60 y 21-34
{ for x in $(seq 21 47); do for y in $(seq 11 27); do echo "$x $y"; done; done; for x in $(seq 42 60); do for y in $(seq 21 34); do echo "$x $y"; done; done; } | sort -u | while read x y; do [ -s tiles/${x}_$y.png ] || echo "$x $y"; done | \
  xargs -r -P 6 -L 1 sh -c 'curl -sS --fail --retry 3 -o "tiles/$0_$1.png" "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/$0/$1.png"'
# hujan bulanan CHPclim v2 (Climate Hazards Center, UCSB)
for m in $(seq -w 1 12); do [ -s hujan/CHPclim2.90-90.$m.tif ] || curl -sS --fail --retry 3 -o hujan/CHPclim2.90-90.$m.tif https://data.chc.ucsb.edu/products/CHPclim/v2/monthly_9090/CHPclim2.90-90.$m.tif; done
echo "bmng.jpg (Blue Marble) dan shadedrelief.jpg perlu diunduh sendiri dari situs NASA Visible Earth dan Natural Earth"
