"""Audit the ComfyUI frontend APIs used by this extension.

Checks the minimum supported ComfyUI release, the latest stable ComfyUI
release, the frontend package currently pinned by ComfyUI master, and the
latest standalone frontend release. This is a source/API check, not a live
ComfyUI runtime test.
"""

from __future__ import annotations

import json
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

MINIMUM_COMFYUI_REF = "v0.46.0"
COMFYUI_REPOSITORY = "Comfy-Org/ComfyUI"
FRONTEND_REPOSITORY = "Comfy-Org/ComfyUI_frontend"
USER_AGENT = "phantom-god-comfyui-nodes-compatibility-audit"
TIMEOUT_SECONDS = 20

FRONTEND_API_REQUIREMENTS = {
    "src/types/comfy.ts": (
        "getCanvasMenuItems?(canvas: LGraphCanvas)",
        "getNodeMenuItems?(node: LGraphNode)",
    ),
    "src/renderer/core/canvas/litegraph/selectionAdapter.ts": (
        "export function selectedCanvasNodes(canvas: LGraphCanvas)",
        "export function menuActionNodes(",
        "selectedItems",
    ),
    "src/lib/litegraph/src/LGraphCanvas.ts": (
        "graph: LGraph",
    ),
    "src/lib/litegraph/src/LGraph.ts": (
        "links: Map<LinkId, LLink>",
        "computeExecutionOrder(",
        "arrange(",
        "setDirtyCanvas(",
    ),
    "src/lib/litegraph/src/LGraphNode.ts": (
        "setPos(x: number, y: number): void",
        "setSize(size: Size): void",
        "computeSize(out?: Size): Size",
    ),
    "src/lib/litegraph/src/LLink.ts": (
        "get origin_id()",
        "get target_id()",
    ),
}


def fetch_text(url: str) -> str:
    request = Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": USER_AGENT,
        },
    )
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return response.read().decode("utf-8")
    except (HTTPError, URLError, TimeoutError) as error:
        raise RuntimeError(f"Could not fetch {url}: {error}") from error


def extract_frontend_package_version(requirements: str, source: str) -> str:
    """Return the exact frontend package pin from a ComfyUI requirements file."""
    pattern = re.compile(
        r"^\s*comfyui-frontend-package\s*==\s*([0-9]+\.[0-9]+\.[0-9]+)\s*(?:#.*)?$",
        re.IGNORECASE,
    )
    matches = [
        match.group(1)
        for line in requirements.splitlines()
        if (match := pattern.match(line))
    ]
    if len(matches) != 1:
        raise ValueError(
            f"{source} must contain exactly one exact "
            f"'comfyui-frontend-package==X.Y.Z' pin; found {len(matches)}."
        )
    return matches[0]


def validate_frontend_sources(
    sources: dict[str, str],
    frontend_version: str,
    baseline: str,
) -> None:
    """Raise a useful error if any required frontend API is absent."""
    missing: list[str] = []
    for path, fragments in FRONTEND_API_REQUIREMENTS.items():
        content = sources.get(path, "")
        if not content:
            missing.append(f"{path} (file missing or empty)")
            continue
        for fragment in fragments:
            if fragment not in content:
                missing.append(f"{path}: {fragment}")

    if missing:
        details = "\n  - ".join(missing)
        raise RuntimeError(
            f"Frontend {frontend_version} failed the API contract for {baseline}:\n"
            f"  - {details}"
        )


def check_frontend_package(frontend_version: str, baseline: str) -> None:
    tag = f"v{frontend_version}"
    sources: dict[str, str] = {}
    for path in FRONTEND_API_REQUIREMENTS:
        url = (
            f"https://raw.githubusercontent.com/{FRONTEND_REPOSITORY}/"
            f"{tag}/{path}"
        )
        sources[path] = fetch_text(url)

    validate_frontend_sources(sources, frontend_version, baseline)


def get_frontend_pin(comfyui_ref: str) -> str:
    url = (
        f"https://raw.githubusercontent.com/{COMFYUI_REPOSITORY}/"
        f"{comfyui_ref}/requirements.txt"
    )
    requirements = fetch_text(url)
    return extract_frontend_package_version(
        requirements,
        f"ComfyUI {comfyui_ref} requirements.txt",
    )


def get_latest_stable_comfyui_tag() -> str:
    url = f"https://api.github.com/repos/{COMFYUI_REPOSITORY}/releases/latest"
    release = json.loads(fetch_text(url))
    tag = release.get("tag_name")
    if not isinstance(tag, str) or not tag:
        raise RuntimeError("GitHub did not return a latest stable ComfyUI release tag.")
    return tag


def get_latest_stable_frontend_tag() -> str:
    url = f"https://api.github.com/repos/{FRONTEND_REPOSITORY}/releases/latest"
    release = json.loads(fetch_text(url))
    tag = release.get("tag_name")
    if not isinstance(tag, str) or not tag:
        raise RuntimeError("GitHub did not return a latest stable frontend release tag.")
    return tag


def main() -> int:
    try:
        stable_ref = get_latest_stable_comfyui_tag()
        latest_frontend_tag = get_latest_stable_frontend_tag()
        baselines = (
            (MINIMUM_COMFYUI_REF, "minimum supported"),
            (stable_ref, "latest stable"),
            ("master", "development branch"),
        )

        checked: set[str] = set()
        for comfyui_ref, label in baselines:
            frontend_version = get_frontend_pin(comfyui_ref)
            if frontend_version not in checked:
                check_frontend_package(
                    frontend_version,
                    f"ComfyUI {comfyui_ref} ({label})",
                )
                checked.add(frontend_version)
            print(
                f"PASS: ComfyUI {comfyui_ref} ({label}) "
                f"uses compatible frontend {frontend_version}"
            )

        latest_frontend_version = latest_frontend_tag.removeprefix("v")
        if latest_frontend_version not in checked:
            check_frontend_package(
                latest_frontend_version,
                f"latest standalone frontend release {latest_frontend_tag}",
            )
            checked.add(latest_frontend_version)
        print(
            f"PASS: latest standalone frontend release {latest_frontend_tag} "
            "exposes every required API"
        )

        print("All required frontend APIs were found in every checked baseline.")
        return 0
    except (RuntimeError, ValueError, json.JSONDecodeError) as error:
        print(f"Upstream compatibility audit failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
