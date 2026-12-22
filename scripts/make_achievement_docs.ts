// App Store Connect için başarım listesi: npx tsx scripts/make_achievement_docs.ts
import { writeFileSync } from 'node:fs';
import { ACHIEVEMENTS } from '../src/core/achievements';

const rows = ACHIEVEMENTS.map(
  (a) => `| \`${a.id}\` | ${a.points} | ${a.tr[0]} | ${a.tr[1]} | ${a.en[0]} | ${a.en[1]} | \`store/achievements/${a.id.split('.').pop()}.png\` |`,
);
writeFileSync(
  'docs/GAME-CENTER.md',
  `# Game Center başarımları

App Store Connect → uygulama → **Game Center** (Services) → Achievements → **+**

- **Achievement ID** alanına aşağıdaki kimliği birebir yaz (sonradan değişmez).
- **Hidden: No**, **Achievable More Than Once: No**.
- English (U.S.) ve Turkish yerelleştirmesi ekle. "Pre-earned" ve "Earned" açıklaması olarak aynı metni kullanabilirsin.
- Sürüm sayfasında Game Center'ı işaretle ve başarımları sürüme ekle.

Toplam puan: ${ACHIEVEMENTS.reduce((s, a) => s + a.points, 0)} / 1000

| Kimlik | Puan | Ad (TR) | Açıklama (TR) | Name (EN) | Description (EN) | Görsel |
| --- | --- | --- | --- | --- | --- | --- |
${rows.join('\n')}
`,
);
console.log(`docs/GAME-CENTER.md: ${ACHIEVEMENTS.length} başarım`);
