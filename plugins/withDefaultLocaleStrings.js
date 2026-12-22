// Android lint (ExtraTranslation) çevirisi olup varsayılanı olmayan anahtarlara yüzünden build'i düşürüyordu.
// locales/en.json içeriğini varsayılan values/strings.xml'e de ekler.
const { withStringsXml, AndroidConfig } = require('@expo/config-plugins');
const en = require('../locales/en.json');
module.exports = (config) =>
  withStringsXml(config, (c) => {
    for (const [name, value] of Object.entries(en)) {
      c.modResults = AndroidConfig.Strings.setStringItem(
        [{ $: { name, translatable: 'false' }, _: String(value) }],
        c.modResults,
      );
    }
    return c;
  });
