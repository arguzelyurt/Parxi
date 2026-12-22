#!/bin/zsh
source ~/.zprofile 2>/dev/null; source ~/.zshrc 2>/dev/null
cd "$(dirname "$0")" || exit 1
npx eas-cli submit --platform ios --profile production --path "$PWD/build-1796652305.ipa" 2>&1 | tee submit.log
echo "BITTI (log: submit.log)"
