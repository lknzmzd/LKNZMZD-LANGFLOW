"""Static contract tests. Run after python3 build.py from the root."""
import json
import re
import sys
import zipfile
from pathlib import Path
from html.parser import HTMLParser
from xml.etree import ElementTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = set()
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            assert not key.startswith('on'), key
            if key == 'id':
                assert value not in self.ids, value
                self.ids.add(value)
            if key in ['href', 'src'] and not value.startswith(('https://', '#')):
                self.refs.add(value.strip('/'))


origin = build.origin_from_env()
for root in (build.SITE, build.EXT):
    for html in root.glob('*.html'):
        parser = Page()
        parser.feed(html.read_text())
        for ref in parser.refs:
            assert (root / ref).exists(), (html, ref)
    for svg in root.glob('*.svg'):
        ElementTree.parse(svg)
    assert origin in (root / 'site.js').read_text()
    assert origin in (root / 'guide.html').read_text()
    for js in root.glob('*.js'):
        assert not re.search(r'\beval\(|new Function\(', js.read_text()), js
manifest = json.loads((build.EXT / 'manifest.json').read_text())
assert manifest['manifest_version'] == 3
assert manifest['version'] == '1.1.0'
assert manifest['content_scripts'][0]['matches'] == [origin + '/*']
assert set(manifest['permissions']) == {'storage', 'activeTab', 'scripting'}
assert 'host_permissions' not in manifest
for path in [*manifest['icons'].values(), *manifest['content_scripts'][0]['js'],
             manifest['action']['default_popup'], manifest['background']['service_worker']]:
    assert (build.EXT / path).is_file()
wrangler = json.loads((build.ROOT / 'wrangler.jsonc').read_text())
assert wrangler['name'] == 'lknzmzd-langflow'
assert wrangler['assets']['directory'] == './dist'
for path, root in [(build.SITE/'downloads/LangFlow-Chrome.zip', build.EXT),
                   (build.ROOT/'build/LangFlow-Cloudflare.zip', build.SITE)]:
    with zipfile.ZipFile(path) as z:
        assert not z.testzip()
        assert set(z.namelist()) == {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
        for name in z.namelist():
            assert z.read(name) == (root/name).read_bytes()
print('Site assets, HTML, manifest, Worker config, allowed origin and both ZIPs passed.')
