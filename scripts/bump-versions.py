#!/usr/bin/env python3
"""Raises the version numbers that keep a browser from mixing new files with cached old ones.

Every file the site shares is fetched under an address that ends in a number
(`rankings.js?v=5`, `site.css?v=8`). A browser that has the file keeps it, so a
changed file needs a new number wherever it is named, and a file that names it
has changed with that and needs a new number as well, up to the page.

This script does the walk. It compares the working tree with a base (the main
branch as GitHub has it), and for every changed file raises the number in every
file that names it, then goes on with those files, until nothing is left. A
number that was already raised since the base is left alone, so running it
twice changes nothing.

    python scripts/bump-versions.py            # raise what needs raising
    python scripts/bump-versions.py --check    # only say what would change; exits 1 if anything would
    python scripts/bump-versions.py --base v1  # compare with another commit

The page generator (scripts/build-guides.py) names files too, in constants
such as ASSETS, MINE and SIGN. They are raised like any other, and the pages it
wrote are raised with them, so running the generator afterwards changes nothing.
"""
import argparse, io, re, subprocess, sys, tarfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
READ = {'.html', '.js', '.mjs', '.css', '.json', '.py'}
SKIP = ('node_modules/', 'api/', 'tests/', '.git/')
REF = re.compile(r'([A-Za-z0-9_@./-]+)\?v=(\{\w+\}|\d+(?:\.\d+)*)')

def git(*args, binary=False):
    out = subprocess.run(['git', *args], cwd=ROOT, check=True, capture_output=True).stdout
    return out if binary else out.decode()

def number(text):
    return tuple(int(part) for part in text.split('.'))

def raised(text):
    parts = text.split('.')
    parts[-1] = str(int(parts[-1]) + 1)
    return '.'.join(parts)

def target(named, by, exists):
    """The file an address names, as a path from the site's root, or None where there is no such file."""
    named = re.sub(r'^(?:https?:)?//(?:www\.)?whatthe\.ai/', '/', named)
    if named.startswith('//') or '://' in named: return None
    if named.startswith('/'):
        tries = [named.lstrip('/')]
    else:
        # A module names its neighbours from where it lies; a script may also name a file from its page, one folder up.
        folder = PurePosixPath(by).parent
        tries = [str(folder / named), str(folder.parent / named), named]
    for path in tries:
        parts = []
        for part in PurePosixPath(path).parts:
            if part == '..':
                if not parts: break
                parts.pop()
            elif part != '.':
                parts.append(part)
        else:
            path = '/'.join(parts)
            if exists(path): return path
    return None

def references(files, exists):
    """Every place a file is named with a number: {target: [(by, start, end, number)]}.
    `files` maps a path to its text. A number held in a generator constant points at the constant."""
    found = {}
    for by, text in files.items():
        for match in REF.finditer(text):
            to = target(match.group(1), by, exists)
            if not to or to == by: continue
            start, end, value = match.start(2), match.end(2), match.group(2)
            if value.startswith('{'):
                constant = re.search(r"^%s\s*=\s*'(\d+(?:\.\d+)*)'" % re.escape(value[1:-1]), text, re.M)
                if not constant: continue
                start, end, value = constant.start(1), constant.end(1), constant.group(1)
            found.setdefault(to, []).append((by, start, end, value))
    return found

def readable(path):
    return PurePosixPath(path).suffix in READ and not path.startswith(SKIP)

def tree():
    names = set(git('ls-files').split('\n') + git('ls-files', '--others', '--exclude-standard').split('\n'))
    names = {name for name in names if name and (ROOT / name).is_file()}
    return names, {name: (ROOT / name).read_text(errors='replace') for name in names if readable(name)}

def base_tree(base):
    names, files = set(), {}
    with tarfile.open(fileobj=io.BytesIO(git('archive', base, binary=True))) as archive:
        for member in archive:
            if not member.isfile(): continue
            names.add(member.name)
            if readable(member.name): files[member.name] = archive.extractfile(member).read().decode(errors='replace')
    return names, files

def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--base', default='origin/main', help='the commit to compare with (default: origin/main)')
    parser.add_argument('--check', action='store_true', help='change nothing; exit 1 if a number would have to be raised')
    args = parser.parse_args()

    old_names, old_files = base_tree(args.base)
    before = {to: max(number(value) for *_, value in refs) for to, refs in references(old_files, old_names.__contains__).items()}
    changed = set(filter(None, git('diff', '--name-only', args.base).split('\n') + git('ls-files', '--others', '--exclude-standard').split('\n')))

    report = []
    while True:
        names, files = tree()
        edits = {}
        for to, refs in references(files, names.__contains__).items():
            if to not in changed or to not in before: continue
            now = [number(value) for *_, value in refs]
            if min(now) > before[to] and len(set(now)) == 1: continue
            top = max(refs, key=lambda ref: number(ref[3]))[3]
            new = raised(top) if number(top) == before[to] else top
            for by, start, end, value in refs:
                if value != new and (start, end) not in [(s, e) for s, e, _ in edits.get(by, [])]:
                    edits.setdefault(by, []).append((start, end, new))
                    report.append((to, by, value, new))
        if not edits: break
        if args.check: break
        for by, places in edits.items():
            text = files[by]
            for start, end, new in sorted(places, reverse=True):
                text = text[:start] + new + text[end:]
            (ROOT / by).write_text(text)
            changed.add(by)

    by_target = {}
    for to, by, value, new in report:
        by_target.setdefault((to, new), []).append(by)
    for (to, new), places in sorted(by_target.items()):
        print(f'{to}: v={new} in {len(places)} file{"s" if len(places) != 1 else ""}')
    if not report:
        print('Every number is up to date.')
    elif args.check:
        print('Run scripts/bump-versions.py to raise them. There may be more once these are raised.')
        sys.exit(1)

if __name__ == '__main__':
    main()
