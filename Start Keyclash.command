#!/bin/zsh
set -e
cd -- "$(dirname -- "$0")"
if ! command -v npm >/dev/null 2>&1; then
  print 'Install Node.js 22.14 or newer, then open this launcher again.'
  read -k 1
  exit 1
fi
if [[ ! -d node_modules ]]; then
  npm ci
fi
npm run build
print '\nOpen http://localhost:2567 in your browser.'
print 'For friends on the same Wi-Fi, use this Mac\x27s LAN IP and port 2567.'
print 'Keep this window open while playing. Press Control-C to stop.\n'
npm start
