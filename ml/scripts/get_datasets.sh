#!/usr/bin/env bash
# Downloads AGROVision core datasets one at a time. Safe to re-run - Kaggle resumes partials.
# DO NOT press Ctrl+C. Just let it run.
cd /c/agrovision/data
K="py -3.11 -m kaggle datasets download"

echo "==================== 1/3  WHEAT leaf rust (242 MB) ===================="
$K -d jocelyndumlao/wheat-nitrogen-deficiency-and-leaf-rust-image -p raw/wheat_leafrust --unzip

echo "==================== 2/3  COTTON (190 MB) ===================="
$K -d seroshkarim/cotton-leaf-disease-dataset -p raw/cotton --unzip

echo "==================== 3/3  RICE (308 MB) ===================="
$K -d dedeikhsandwisaputra/rice-leafs-disease-dataset -p raw/rice --unzip

echo
echo "==================== DONE ===================="
du -sh raw/* 2>/dev/null
