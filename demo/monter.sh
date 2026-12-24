#!/bin/sh
# Filme la démo, compose la musique et monte la vidéo (1080p dans release/, 720p dans docs/). Demande ffmpeg et le serveur `npm run dev`.
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
mkdir -p release
npx electron demo/filmer.cjs "$T/image.mp4" "$T/profil"
node demo/musique.mjs "$T/image.mp4.json" "$T/son.wav"
ffmpeg -y -loglevel error -i "$T/image.mp4" -i "$T/son.wav" -map 0:v -map 1:a -c:v libx264 -preset slower -crf 25 -pix_fmt yuv420p -af loudnorm=I=-16:TP=-1.5 -ar 48000 -c:a aac -b:a 128k -movflags +faststart -t 90 release/meridia-demo.mp4
# Version légère : au-delà de quelques Mo, GitHub ne lit pas la vidéo dans la page.
ffmpeg -y -loglevel error -i "$T/image.mp4" -i "$T/son.wav" -map 0:v -map 1:a -vf scale=1280:720:flags=lanczos -c:v libx264 -preset veryslow -crf 28 -pix_fmt yuv420p -af loudnorm=I=-16:TP=-1.5 -ar 48000 -c:a aac -b:a 96k -movflags +faststart -t 90 docs/meridia-demo.mp4
