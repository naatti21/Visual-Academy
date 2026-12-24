#!/usr/bin/env bash
set -euo pipefail
export MAGICK_THREAD_LIMIT=2
mkdir -p work delivery/jpg-3000 delivery/webp-1200
# Create each master once; all variants are rendered from that same pixel grid.
render() {
  local name="$1" source="$2" basegain="$3" gravity="$4"
  magick "sources/$source.jpg" -auto-orient -colorspace sRGB -strip -gravity "$gravity" -resize '3000x2000^' -extent 3000x2000 +repage -colorspace RGB -evaluate multiply "$basegain" -clamp -colorspace sRGB -depth 16 "work/$name.miff"
  for style in ennen alivalotus ylivalotus kylma lammin kyllainen harmaa; do
    local -a op
    case "$style" in
      ennen) op=();;
      alivalotus) op=(-colorspace RGB -evaluate multiply 0.25 -clamp -colorspace sRGB);;
      ylivalotus) op=(-colorspace RGB -evaluate multiply 4 -clamp -colorspace sRGB);;
      # Chromatic gains in linear RGB, luminance-normalized at neutral grey.
      kylma) op=(-colorspace RGB -color-matrix '0.819 0 0 0 1.024 0 0 0 1.270' -clamp -colorspace sRGB);;
      lammin) op=(-colorspace RGB -color-matrix '1.187 0 0 0 0.973 0 0 0 0.710' -clamp -colorspace sRGB);;
      # Saturation via HSL: hue and lightness held constant before gamut/quantization.
      kyllainen) op=(-modulate 100,165,100);;
      harmaa) op=(-modulate 100,25,100);;
    esac
    magick "work/$name.miff" "${op[@]}" -strip -depth 8 -sampling-factor 4:4:4 -quality 91 "delivery/jpg-3000/$name-$style.jpg"
    magick "work/$name.miff" "${op[@]}" -resize 1200x800 -strip -depth 8 -quality 86 "delivery/webp-1200/$name-$style.webp"
  done
}
render kukkapenkki flower2 1.0 Center
render kaupunkikatu street1 1.12 Center
render kahvikuppi cup1 1.40 Center
render koira dog1 1.15 West
render vuori mountain2 1.0 Center
