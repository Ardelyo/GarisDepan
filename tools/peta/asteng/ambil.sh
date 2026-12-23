#!/bin/sh
# Unduh bahan mentah peta Asia Tenggara. Pakai: sh tools/peta/asteng/ambil.sh <folder-kerja> <folder-natural-earth>
# Sekitar 1,2 GB dan bisa diulang: berkas yang sudah ada dilewati. Perlu curl, unzip, dan python3 dengan rasterio (hanya untuk WorldCover).
# Sesudahnya: mentah.py <kerja>, sungai.py <kerja>, panggang.py <kerja> public/peta/asteng --ne <folder-natural-earth>, lalu rupa.py <kerja> public/peta/asteng --karang <folder-natural-earth>/ne_10m_reefs
set -eu
K=$1; NE=$2; SINI=$(cd "$(dirname "$0")" && pwd); mkdir -p "$K/ubin9" "$K/wc" "$K/hujan" "$K/hidro/isi" "$NE"
ambil() { [ -s "$2" ] || { curl -fsSL --retry 4 -o "$2.sebagian" "$1" && mv "$2.sebagian" "$2"; }; }

# Natural Earth 1:10 juta (domain publik)
for q in physical/ne_10m_land physical/ne_10m_minor_islands physical/ne_10m_reefs cultural/ne_10m_railroads cultural/ne_10m_roads cultural/ne_10m_admin_1_states_provinces; do
  n=${q#*/}; ambil "https://naciscdn.org/naturalearth/10m/$q.zip" "$NE/$n.zip"; [ -d "$NE/$n" ] || unzip -q "$NE/$n.zip" -d "$NE/$n"
done
# ketinggian: petak terrarium zoom 9, Mapzen Terrain Tiles di AWS Open Data (SRTM dan lainnya)
python3 -I "$SINI/daftar_ubin.py" | while read -r x y; do [ -s "$K/ubin9/${x}_$y.png" ] || echo "$x $y"; done | xargs -P 6 -L 1 sh -c 'curl -fsS --retry 4 -o "'"$K"'/ubin9/$0_$1.png" "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/$0/$1.png"'
# sungai: HydroRIVERS v1.0, Asia dan Australasia
for q in as au; do ambil "https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_${q}_shp.zip" "$K/hidro/$q.zip"; [ -d "$K/hidro/isi/HydroRIVERS_v10_${q}_shp" ] || unzip -q "$K/hidro/$q.zip" -d "$K/hidro/isi"; done
# hujan bulanan: CHPclim v2
for b in 01 02 03 04 05 06 07 08 09 10 11 12; do ambil "https://data.chc.ucsb.edu/products/CHPclim/v2/monthly_9090/CHPclim2.90-90.$b.tif" "$K/hujan/CHPclim2.90-90.$b.tif"; done
# tutupan lahan: ESA WorldCover 2021 v200, dibaca dari lapisan ikhtisarnya
python3 "$SINI/ambil_wc.py" "$K/wc"
