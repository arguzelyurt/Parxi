#!/bin/zsh
# Parxi 1.0.2: test -> iOS build -> TestFlight. Çift tıklayarak çalıştırılır.
source ~/.zprofile 2>/dev/null; source ~/.zshrc 2>/dev/null
cd "$(dirname "$0")" || exit 1
git checkout animasyonlar-1.0.1 || exit 1
npm test || { echo "TESTLER BASARISIZ - build alinmadi"; exit 1; }
npx eas-cli whoami || { echo "EAS girisi yok: npx eas-cli login"; exit 1; }
OUT="$PWD/build-$(date +%s).ipa"
npx eas-cli build --platform ios --profile production --local --non-interactive --output "$OUT" 2>&1 | tee testflight.log
[ -f "$OUT" ] || { echo "BUILD BASARISIZ"; exit 1; }
npx eas-cli submit --platform ios --profile production --path "$OUT" --non-interactive 2>&1 | tee -a testflight.log
echo "BITTI (log: testflight.log)"
