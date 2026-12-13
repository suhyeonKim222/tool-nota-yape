#!/usr/bin/env python3
"""Check the offline bundle with Python's standard library and Node."""

import hashlib
import json
import os
import re
import subprocess
import sys
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
WORKER = DOCS / "sw.js"
JS_SUFFIXES = {".js", ".mjs", ".cjs"}
IGNORED_DIRS = {
    ".git", ".agents", ".codex", ".aws", ".venv", "venv",
    "node_modules", "__pycache__", ".pytest_cache",
}
NON_CACHE_FILES = {".gitkeep", ".nojekyll"}
NETWORK_URL = re.compile(
    r"\b(?:https?|ftps?|wss?)[:][/\\]{2}"
    r"|(?<=[\s=\"'`(\[,])//(?=[\w\[])(?:[^\s/\"'`<>]+\.[\w-]+)"
    r"|(?<=[\"'`(=])//(?=[\w\[])",
    re.IGNORECASE,
)
SVG_NAMESPACE = re.compile(
    r"""(\sxmlns\s*=\s*)(["'])http://www\.w3\.org/2000/svg\2"""
)
JS_STRING = r"""(?:"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')"""
JS_COMMENTS = re.compile(rf"{JS_STRING}|`[^`]*`|//[^\r\n]*|/\*[\s\S]*?\*/")
MODULE_LINK = re.compile(
    r"(?<![\w$.])(?:import\s*(?:\(\s*|(?=['\"])|"
    r"(?:[\w$*,\s]+|\{[^}]*\})+?\s+from\s*)"
    r"|export\s*(?:\{[^}]*\}|\*(?:\s+as\s+[\w$]+)?)\s+from\s*)"
    rf"(?P<url>{JS_STRING})"
)
CSS_LINK = re.compile(
    r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)"""
    r"""|@import\s+(?:"([^"]*)"|'([^']*)')""",
    re.IGNORECASE,
)
SECRET_PATTERNS = {
    "private key": r"-----BEGIN (?:[\w ]+ )?PRIVATE KEY-----",
    "provider credential": (
        r"\b(?:gh[pousr]_[\w]{20,}|github_pat_[\w]{20,}|"
        r"(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|"
        r"xox[baprs]-[\w-]{10,}|sk_(?:live|test)_[\w]{12,}|"
        r"sk-(?:proj-)?[\w-]{20,}|eyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,})\b"
    ),
    "hardcoded credential": (
        r'''(?i)\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|'''
        r'''client[_-]?secret|password|secret[_-]?key)["']?\s*[:=]\s*'''
        r'''["'][^"'\r\n]{6,}["']'''
    ),
    "possible Peruvian mobile number": r"(?<![\w-])(?:\+51[ -]?)?9\d{2}[ -]?\d{3}[ -]?\d{3}(?![\w-])",
}
DEMO_QR = DOCS / "assets/sample-qr.svg"
# Fingerprint the reviewed decorative SVG. Replacing it requires a new review.
DEMO_QR_SHA256 = "e473d59b4b0448122bc7a1b9c038f1003fc8237edf66013aa5563e80e6b72c31"
SALE = "Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)"
QUOTE = "Cotización referencial — Documento no tributario"
UI_PRIVACY = "Tu historial de ventas, tu logo y tu código QR se guardan solo en tu dispositivo."
RECEIPT_PRIVACY = "Tus ventas, logo y código QR se guardan solo en tu dispositivo."


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.text = []
        self.raw_text_tag = None

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style", "template", "noscript"}:
            self.raw_text_tag = tag
        for name, value in attrs:
            if value is None:
                continue
            if name in {"href", "src", "xlink:href", "poster", "action", "formaction"}:
                self.links.append(value)
            if name == "srcset":
                candidates = value
                while candidates := candidates.lstrip(" ,\t\r\n\f"):
                    match = re.match(r"\S+", candidates)
                    url = match[0]
                    self.links.append(url.rstrip(","))
                    candidates = candidates[match.end():]
                    if not url.endswith(","):
                        candidates = candidates.partition(",")[2]

    def handle_endtag(self, tag):
        if tag == self.raw_text_tag:
            self.raw_text_tag = None

    def handle_data(self, data):
        if self.raw_text_tag is None:
            self.text.append(data)


def repository_files():
    for directory, subdirs, filenames in os.walk(ROOT):
        # Scan local files independently of Git's index or ignore rules.
        subdirs[:] = sorted(set(subdirs) - IGNORED_DIRS)
        for name in sorted(filenames):
            yield Path(directory) / name
        for name in subdirs:
            path = Path(directory) / name
            if path.is_symlink():
                yield path


def read_text(path):
    data = path.read_bytes()
    if b"\0" in data:
        return None
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return None


def without_js_comments(source):
    return JS_COMMENTS.sub(
        lambda match: " " if match[0].startswith(("//", "/*")) else match[0], source
    )


def report(errors, path, message):
    errors.append(f"{path.relative_to(ROOT).as_posix()}: {message}")


def check_link(errors, source, value, *, base=None, module=False, cache=False):
    value = value.strip()
    if not (module or cache) and value.startswith(("#", "data:", "blob:")):
        return None
    if not value.startswith(("./", "../")):
        report(errors, source, "expected a relative asset or module URL")
        return None

    url = urlsplit(value)
    path = unquote(url.path)
    if re.search(r"[\\\x00-\x1f]", path) or re.search(r"%2f", url.path, re.IGNORECASE):
        report(errors, source, "invalid character in relative URL")
        return None
    target = ((base or source.parent) / path).resolve()
    if not target.is_relative_to(DOCS):
        report(errors, source, "relative URL escapes docs/")
        return None
    if cache and value != "./":
        canonical_url = "./" + quote(target.relative_to(DOCS).as_posix())
        if value != canonical_url or target.is_dir():
            report(errors, source, "precache URL must use the canonical relative path of a static file")
            return None
    if target.is_dir() and path.endswith("/") and not module:
        target = target / "index.html"
    if not target.is_file() or (module and target.suffix not in JS_SUFFIXES):
        report(errors, source, f"missing or invalid target {target.relative_to(DOCS)}")
        return None
    return target


def check_manifest(errors, path, source):
    def visit(value):
        if isinstance(value, list):
            for item in value:
                visit(item)
        elif isinstance(value, dict):
            for key, item in value.items():
                if key in {"src", "url", "start_url", "scope", "action", "id"}:
                    if isinstance(item, str):
                        check_link(errors, path, item)
                    else:
                        report(errors, path, f"manifest {key} must be a URL string")
                else:
                    visit(item)

    try:
        visit(json.loads(source))
    except json.JSONDecodeError:
        report(errors, path, "invalid manifest JSON")


def check_javascript(errors, path, source):
    mode = "commonjs" if path == WORKER or path.suffix == ".cjs" else "module"
    result = subprocess.run(
        ["node", "--check", f"--input-type={mode}"],
        input=source, text=True, capture_output=True, check=False,
    )
    if result.returncode:
        # Avoid echoing the input line, which could contain personal information.
        report(errors, path, "JavaScript syntax check failed (node --check)")

    source = without_js_comments(source)
    for match in MODULE_LINK.finditer(source):
        check_link(errors, path, match["url"][1:-1], module=True)
    for match in re.finditer(rf"\bnew\s+URL\(\s*({JS_STRING})\s*,\s*import\.meta\.url", source):
        check_link(errors, path, match[1][1:-1])
    for match in re.finditer(rf"\bserviceWorker\.register\(\s*({JS_STRING})|(['\"]\./assets/[^'\"]+['\"])", source):
        value = match[1] or match[2]
        check_link(errors, path, value[1:-1], base=DOCS)


def check_precache(errors, source, docs_files):
    declaration = re.search(
        r"(?m)^[ \t]*const\s+PRECACHE_ASSETS\s*=\s*\[([^\]]*)\]\s*;",
        without_js_comments(source),
    )
    literal_list = rf"\s*(?:{JS_STRING}\s*,\s*)*(?:{JS_STRING}\s*)?"
    if not declaration or not re.fullmatch(literal_list, declaration[1]):
        report(errors, WORKER, "expected PRECACHE_ASSETS to be an explicit array of URL strings")
        return
    urls = [match[0][1:-1] for match in re.finditer(JS_STRING, declaration[1])]
    if "./" not in urls or "./index.html" not in urls:
        report(errors, WORKER, "PRECACHE_ASSETS must include ./ and ./index.html")
    if len(urls) != len(set(urls)):
        report(errors, WORKER, "duplicate URLs in PRECACHE_ASSETS")
    cached = {check_link(errors, WORKER, url, cache=True) for url in urls}
    for missing in sorted(docs_files - cached):
        report(errors, WORKER, f"PRECACHE_ASSETS is missing ./{missing.relative_to(DOCS).as_posix()}")


def check_secrets(errors, path, source):
    name = path.name.lower()
    if name == ".env" or name.startswith(".env.") or path.suffix.lower() in {".key", ".p12", ".pfx"}:
        report(errors, path, "secret-bearing file")
    if source is not None:
        for description, pattern in SECRET_PATTERNS.items():
            for match in re.finditer(pattern, source):
                if description == "possible Peruvian mobile number" and re.sub(r"\D", "", match[0]) in {
                    "900000000", "51900000000",
                }:
                    continue
                line = source.count("\n", 0, match.start()) + 1
                report(errors, path, f"line {line} contains a {description}")
    if path == DEMO_QR and hashlib.sha256(path.read_bytes()).hexdigest() != DEMO_QR_SHA256:
        report(errors, path, "demo QR differs from the reviewed synthetic fixture")
    if (path != DEMO_QR and path.is_relative_to(DOCS / "assets")
            and path.suffix.lower() in {".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"}
            and re.search(r"(?:qr|yape|plin)", name)):
        report(errors, path, "unreviewed payment QR asset")


def verify():
    errors = []
    docs_files = set()
    bundle = {}
    for path in repository_files():
        in_docs = path.is_relative_to(DOCS)
        if path.is_symlink():
            if in_docs:
                report(errors, path, "symlinks are unsupported in the deployable bundle")
            continue
        source = read_text(path)
        check_secrets(errors, path, source)
        if not in_docs:
            continue
        # The browser manages its worker script. Dotfiles are deployment/scaffold metadata.
        if path != WORKER and path.name not in NON_CACHE_FILES:
            docs_files.add(path)
        if source is None:
            if path.suffix.lower() in JS_SUFFIXES | {".html", ".svg", ".css", ".webmanifest"}:
                report(errors, path, "expected UTF-8 source")
            continue

        bundle[path] = source
        suffix = path.suffix.lower()
        markup_source = SVG_NAMESPACE.sub(r"\1\2\2", source) if suffix == ".svg" else source
        if NETWORK_URL.search(unescape(markup_source)):
            report(errors, path, "external network URL")
        if suffix in {".html", ".svg"}:
            markup = Markup()
            markup.feed(source)
            markup.close()
            for link in markup.links:
                check_link(errors, path, link)
            if path == DOCS / "index.html":
                bundle[path] = " ".join(" ".join(markup.text).split())
        if suffix in {".css", ".html", ".svg"}:
            for match in CSS_LINK.finditer(re.sub(r"/\*[\s\S]*?\*/", "", source)):
                check_link(errors, path, next(group for group in match.groups() if group is not None))
        if suffix == ".webmanifest":
            check_manifest(errors, path, source)
        if suffix in JS_SUFFIXES:
            check_javascript(errors, path, source)

    for name in ("index.html", "manifest.webmanifest", "sw.js", "assets/sample-qr.svg"):
        if DOCS / name not in bundle:
            report(errors, DOCS / name, "required source file is missing")
    if WORKER in bundle:
        check_precache(errors, bundle[WORKER], docs_files)
    for name, strings in (
        ("index.html", (UI_PRIVACY, SALE)),
        ("js/core/receipt.js", (SALE, QUOTE)),
        ("js/render/canvas-renderer.js", (RECEIPT_PRIVACY,)),
    ):
        path = DOCS / name
        for copy in strings:
            if copy not in bundle.get(path, ""):
                report(errors, path, f"missing required Spanish copy: {copy}")
    return errors


def main():
    try:
        errors = verify()
    except OSError as error:
        print(f"Static verification could not run: {error}", file=sys.stderr)
        return 1
    if errors:
        print("Static verification failed:", *errors, sep="\n", file=sys.stderr)
        return 1
    print("Static verification passed (URLs, links, precache, syntax, Spanish copy, secrets).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
