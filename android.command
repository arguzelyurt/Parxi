#!/bin/zsh
# Parxi 1.0.1: test -> Android AAB (EAS bulut) -> Play Console'a elle yüklenecek. Çift tıklayarak çalıştırılır.
source ~/.zprofile 2>/dev/null; source ~/.zshrc 2>/dev/null
cd "$(dirname "$0")" || exit 1
npm test || { echo "TESTLER BASARISIZ - build alinmadi"; exit 1; }
npx eas-cli whoami || { echo "EAS girisi yok: npx eas-cli login"; exit 1; }
# Ilk build: keystore sorusu cikarsa "Generate new keystore" -> Yes de (interaktif olmali)
npx eas-cli build --platform android --profile production 2>&1 | tee android.log
echo "BITTI - AAB indirme linki yukarida (log: android.log)"
