#!/usr/bin/env bash
# Resumable PlantWild download - safe to stop (Ctrl+C) and re-run; it continues where it left off.
export HF_HUB_ENABLE_HF_TRANSFER=0
cd /c/agrovision/data
for i in $(seq 1 40); do
  echo "--- attempt $i ---"
  py -3.11 -m huggingface_hub.commands.huggingface_cli download \
      uqtwei2/PlantWild plantwild.zip \
      --repo-type dataset --local-dir /c/agrovision/data && { echo "DOWNLOAD COMPLETE"; break; }
  echo "dropped; retrying in 10s..."
  sleep 10
done
ls -lh /c/agrovision/data/plantwild.zip 2>/dev/null
