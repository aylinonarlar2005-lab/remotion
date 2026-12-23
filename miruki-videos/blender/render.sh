#!/bin/sh
# Rendert die Blender-Ebenen nach public/dj/, vier Prozesse parallel. PY zeigt auf ein Python mit installiertem bpy.
cd "$(dirname "$0")/.." || exit 1
for k in ${*:-ball case deck}; do
	for i in 0 1 2 3; do ${PY:-python3} blender/dj_props.py "$k" "public/dj/$k" "$i/4" & done
	wait
done
