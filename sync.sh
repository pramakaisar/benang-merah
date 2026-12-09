#!/bin/sh
# Copy the reader into the MediaWiki extension so both use the same code.
set -e
cd "$(dirname "$0")"
cp web/app.js web/app.css mediawiki/BenangMerah/resources/
mkdir -p mediawiki/BenangMerah/resources/fonts
cp web/fonts/*.woff2 mediawiki/BenangMerah/resources/fonts/
echo "synced"
