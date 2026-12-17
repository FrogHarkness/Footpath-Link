"""Build one local WebKit page, plus native dialog strings. No remote assets."""
import json
import plistlib
from pathlib import Path
import sys

root = Path(__file__).resolve().parent.parent
web = root / 'Web'
contents = Path(sys.argv[1])
res = contents / 'Resources'
res.mkdir(exist_ok=True, parents=True)
langs = ['en', 'ja', 'ko', 'es', 'fr', 'zh-Hant', 'zh-Hans']
strings = {lang: {} for lang in langs}
for row in (web / 'strings.txt').read_text().splitlines():
    if not row.strip():
        continue
    k, *vals = row.split('|')
    if len(vals) != len(langs) or not all(vals) or k in strings['en']:
        raise ValueError(f'Bad localization row {k}')
    for lang, value in zip(langs, vals):
        strings[lang][k] = value
table = json.dumps(strings, ensure_ascii=False)
(res / 'strings.json').write_text(table)
s = (web / 'index.html').read_text()
s = s.replace('/*LOCALIZATION*/{}', table)
s = s.replace('/*TRACESET*/[]', (web/'reference.json').read_text().strip())
s = s.replace('<!--CONTACT-->', (web/'contact.html').read_text())
s = s.replace('/*SHOES*/[]', (web/'shoes.json').read_text().strip())
s = s.replace('/*ANKLE_DATA*/[]', (web/'ankle.json').read_text().strip())
for marker, name in [('STYLE','style.css'), ('ENGINE','engine.js'), ('COMPARE','compare.js'), ('CONTACTSTYLE','contact.css'),
                     ('CONTACT','contact.js'), ('ANKLE','ankle.js'), ('SHOE','shoe.js'),
                     ('STUDY','contactView.js'), ('CLIENT','client.js')]:
    s = s.replace('/*'+marker+'*/', (web/name).read_text())
(res / 'index.html').write_text(s)
for lang in langs:
    dest = res / (lang + '.lproj')
    dest.mkdir(exist_ok=True)
    notice = json.dumps(strings[lang]['notice'], ensure_ascii=False)
    (dest / 'InfoPlist.strings').write_text('"NSBluetoothAlwaysUsageDescription" = ' + notice + ';\n')
info = dict(CFBundleIdentifier='io.github.frogharkness.FootpathLink',
            CFBundleDisplayName='Footpath Link', CFBundleName='Footpath Link',
            CFBundleExecutable='FootpathLink', CFBundleIconFile='AppIcon',
            CFBundlePackageType='APPL', CFBundleShortVersionString='1.2.0',
            CFBundleVersion='3', CFBundleDevelopmentRegion='en',
            CFBundleLocalizations=langs, NSHighResolutionCapable=True,
            LSMinimumSystemVersion='13.0', NSPrincipalClass='NSApplication',
            NSBluetoothAlwaysUsageDescription=strings['en']['notice'])
(contents / 'Info.plist').write_bytes(plistlib.dumps(info))
