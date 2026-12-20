"""Produce a static Pages directory and a matching unpacked and zipped MV3 extension."""
import json
import os
import re
import shutil
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
SITE = ROOT / 'dist'
EXT = ROOT / 'build' / 'chrome'
DEFAULT = 'https://lknzmzd-langflow.pages.dev'


def origin_from_env():
    value = os.environ.get('LANGFLOW_ORIGIN', DEFAULT).removesuffix('/')
    if value == 'http://localhost:8788':
        return value
    if not re.fullmatch(r'https://[a-z0-9.-]+', value):
        raise SystemExit('LANGFLOW_ORIGIN must be a lowercase HTTPS origin without a path.')
    host = urlsplit(value).hostname
    if host.count('.') < 1 or len(host) > 253 or not all(
        re.fullmatch('[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?', label)
        for label in host.split('.')
    ):
        raise SystemExit('Invalid hostname.')
    return value


def archive(directory, dest):
    # Fixed timestamps and metadata make package verification repeatable.
    with zipfile.ZipFile(dest, 'w') as package:
        for path in sorted(directory.rglob('*')):
            if path.is_file():
                info = zipfile.ZipInfo(path.relative_to(directory).as_posix(), (2026, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o100644 << 16
                package.writestr(info, path.read_bytes())


def build():
    origin = origin_from_env()
    for path in (SITE, EXT):
        if path.exists():
            shutil.rmtree(path)
        path.mkdir(parents=True)
    shutil.copytree(ROOT / 'web', SITE, dirs_exist_ok=True)
    shutil.copytree(ROOT / 'shared', SITE, dirs_exist_ok=True)
    (SITE / 'site.js').write_text('const LANGFLOW_ORIGIN = ' + json.dumps(origin) + ';\n')
    for page in ('guide.html','privacy.html'):
        path = SITE / page
        path.write_text(path.read_text().replace('__ORIGIN__', origin))
    shutil.copytree(ROOT / 'extension', EXT, dirs_exist_ok=True)
    manifest = EXT / 'manifest.json'
    manifest.write_text(manifest.read_text().replace('__ORIGIN__', origin))
    json.loads(manifest.read_text())
    for item in SITE.iterdir():
        if item.name not in ('_headers', '404.html'):
            shutil.copyfile(item, EXT / item.name)
    (SITE / 'downloads').mkdir()
    archive(EXT, SITE / 'downloads' / 'LangFlow-Chrome.zip')
    archive(SITE, ROOT / 'build' / 'LangFlow-Cloudflare.zip')
    print(f'LangFlow ready for {origin} | dist/ | build/chrome/')


if __name__ == '__main__':
    build()
