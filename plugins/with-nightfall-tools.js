const { withAndroidManifest, withMainApplication } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

module.exports = function withNightfallTools(config) {
  config = withAndroidManifest(config, mod => {
    const manifest = mod.modResults.manifest;
    const queries = manifest.queries ??= [{}];
    const intents = queries[0].intent ??= [];
    const action = 'android.intent.action.TTS_SERVICE';
    if (!intents.some(intent => intent.action?.some(item => item.$['android:name'] === action))) {
      intents.push({ action: [{ $: { 'android:name': action } }] });
    }
    return mod;
  });
  return withMainApplication(config, mod => {
    const source = mod.modResults;
    const anchor = 'PackageList(this).packages.apply {';
    const add = 'add(com.nightfall.tools.NightfallPackage())';
    if (!source.contents.includes(anchor)) throw new Error('找不到安卓模块注册位置');
    if (!source.contents.includes(add)) source.contents = source.contents.replace(anchor, `${anchor}\n          ${add}`);
    const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java/com/nightfall/tools');
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(mod.modRequest.projectRoot, 'plugins/NightfallTools.kt'), path.join(dir, 'NightfallTools.kt'));
    return mod;
  });
};
