#!/usr/bin/env python3
import argparse
import shutil
from pathlib import Path


def copy_tree(src: Path, dst: Path) -> None:
    if dst.exists():
        if dst.is_dir():
            shutil.rmtree(dst)
        else:
            dst.unlink()
    shutil.copytree(src, dst)


def copy_item(src: Path, dst: Path) -> None:
    if src.is_dir():
        copy_tree(src, dst)
    else:
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists():
            dst.unlink()
        shutil.copy2(src, dst)


def main() -> int:
    parser = argparse.ArgumentParser(description='Apply Remotion demo template into a repo.')
    parser.add_argument('--repo', default='.', help='Repo root to apply template into (default: .)')
    parser.add_argument(
        '--template-dir',
        default=str(Path(__file__).resolve().parent.parent / 'template'),
        help='Template root (default: ../template)',
    )
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    template_root = Path(args.template_dir).resolve()

    if not template_root.is_dir():
        raise SystemExit(f'missing template root: {template_root}')

    scripts_dst = repo / 'public' / 'scripts'
    scripts_dst.mkdir(parents=True, exist_ok=True)
    globals_src = template_root / 'public' / 'scripts' / 'globals.json'
    globals_dst = scripts_dst / 'globals.json'

    for item in sorted(template_root.iterdir()):
        # Never overwrite AI outputs
        if item.name == 'public':
            public_dst = repo / 'public'
            public_dst.mkdir(parents=True, exist_ok=True)
            for sub in item.iterdir():
                if sub.name == 'scripts':
                    continue
                copy_item(sub, public_dst / sub.name)
            continue

        copy_item(item, repo / item.name)

    if globals_src.is_file() and not globals_dst.exists():
        copy_item(globals_src, globals_dst)

    print(f'Applied template to: {repo}')
    print('- Copied project root files, src/, scripts/, and public/data/.')
    print('Note: public/scripts is preserved (AI outputs only).')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
