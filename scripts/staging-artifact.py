#!/usr/bin/env python3
"""Package and safely restore a bounded staging build; no third-party modules."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import sys
import tarfile

MAX_BYTES = 200 * 1024 * 1024
MAX_FILES = 10000
SHA = re.compile(r"^[0-9a-f]{40}$")
NAME = re.compile(r"^dist/(server|client)/[A-Za-z0-9_./-]+$")


def allowed(name):
    p = PurePosixPath(name)
    if not NAME.fullmatch(name) or any(part in ("", ".", "..") for part in name.split("/")):
        return False
    if any(part.startswith(".") for part in p.parts):
        return name == "dist/client/.assetsignore"
    if p.name.endswith(".env"):
        return False
    if p.parts[1] == "server":
        return name == "dist/server/wrangler.json" or name.endswith((".mjs", ".mjs.map"))
    return True


def collect(root):
    files = {}
    total = 0
    if root.is_symlink() or not root.is_dir():
        raise ValueError("invalid build directory")
    for path in sorted(root.rglob("*")):
        if path.is_symlink() or not (path.is_file() or path.is_dir()):
            raise ValueError("links and special files are forbidden")
        if path.is_dir():
            continue
        name = path.as_posix()
        size = path.stat().st_size
        total += size
        if not allowed(name) or size > MAX_BYTES or total > MAX_BYTES or len(files) >= MAX_FILES:
            raise ValueError("unexpected artifact file")
        files[name] = path.read_bytes()
    validate_files(files)
    return files


def validate_files(files):
    if len(files) > MAX_FILES or sum(map(len, files.values())) > MAX_BYTES:
        raise ValueError("artifact exceeds limits")
    if not {"dist/server/entry.mjs", "dist/server/wrangler.json", "dist/client/_headers"} <= files.keys():
        raise ValueError("artifact is incomplete")


def manifest(files, sha):
    return {
        "source_sha": sha,
        "files": {
            name: {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            for name, data in sorted(files.items())
        },
    }


def create(sha, archive):
    if not SHA.fullmatch(sha):
        raise ValueError("invalid source SHA")
    files = collect(Path("dist"))
    files["manifest.json"] = json.dumps(manifest(files, sha), sort_keys=True).encode()
    with tarfile.open(archive, "w:gz", format=tarfile.USTAR_FORMAT) as tar:
        for name, data in sorted(files.items()):
            info = tarfile.TarInfo(name)
            info.size = len(data)
            info.mode = 0o644
            tar.addfile(info, io.BytesIO(data))


def restore(sha, expected_digest, archive, destination):
    if not SHA.fullmatch(sha) or not re.fullmatch(r"[0-9a-f]{64}", expected_digest):
        raise ValueError("invalid expected identity")
    archive_path = Path(archive)
    if archive_path.stat().st_size > MAX_BYTES:
        raise ValueError("archive exceeds size limit")
    if hashlib.sha256(archive_path.read_bytes()).hexdigest() != expected_digest:
        raise ValueError("artifact digest mismatch")
    files = {}
    with tarfile.open(archive, "r:gz") as tar:
        for member in tar:
            if (
                not member.isfile()
                or member.name in files
                or (member.name != "manifest.json" and not allowed(member.name))
                or member.size > MAX_BYTES
                or len(files) >= MAX_FILES + 1
                or sum(map(len, files.values())) + member.size > MAX_BYTES
            ):
                raise ValueError("unsafe archive content")
            stream = tar.extractfile(member)
            if stream is None:
                raise ValueError("unreadable archive member")
            data = stream.read(member.size + 1)
            if len(data) != member.size:
                raise ValueError("truncated archive")
            files[member.name] = data
    metadata = json.loads(files.pop("manifest.json"))
    validate_files(files)
    if metadata != manifest(files, sha):
        raise ValueError("artifact manifest mismatch")
    base = Path(destination)
    if not base.is_dir() or any(base.iterdir()):
        raise ValueError("destination must be an empty directory")
    for name, data in files.items():
        path = base.joinpath(*PurePosixPath(name).parts)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as output:
            output.write(data)


try:
    if sys.argv[1] == "create" and len(sys.argv) == 4:
        create(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == "restore" and len(sys.argv) == 6:
        restore(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        raise ValueError("invalid artifact command")
except (IndexError, ValueError, OSError, tarfile.TarError, KeyError) as error:
    print(f"Artifact rejected: {type(error).__name__}", file=sys.stderr)
    sys.exit(1)
