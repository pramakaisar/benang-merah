#!/bin/sh
# Install the local test wiki, turn on the extension, and load the sample entries as wiki pages.
set -e
cd "$(dirname "$0")"
W="docker compose exec -T wiki"
if ! $W test -f /var/www/html/LocalSettings.php; then
  $W php maintenance/run.php install --dbtype=sqlite --dbpath=/var/www/data \
    --server=http://localhost:8765 --scriptpath="" --lang=en --pass=benangmerah-dev-only \
    "Wiki contoh" Admin
  $W sh -c 'cat >> /var/www/html/LocalSettings.php' <<'P'
wfLoadExtension( 'BenangMerah' );
$wgLanguageCode = 'en';
$wgDefaultSkin = 'vector-2022';
wfLoadSkin( 'Vector' );
$wgGroupPermissions['*']['edit'] = false;
$wgNamespaceProtection[3200] = [ 'edit' ];
$wgSitename = 'Wiki contoh';
P
  $W php maintenance/run.php update --quick
  $W chown -R www-data:www-data /var/www/data
fi
python3 ../core/seed_wiki.py ../data/sample/entries.json seed
for f in seed/*.wiki; do
  title=$(head -1 "$f"); tail -n +2 "$f" | $W php maintenance/run.php edit --user Admin --summary "Sample entry for the Benang Merah demo" "$title" >/dev/null
done
echo "wiki ready at http://localhost:8765"
