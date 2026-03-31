"""
Security utilities for DAW project uploads.

Validates:
  1. File size limit (configurable via DAW_PROJECT_MAX_SIZE_MB, default 500 MB)
  2. Outer container must be .zip
  3. Zip must contain the expected DAW project file extension for the declared daw_type
  4. Zip-slip protection (no absolute paths or path traversal)
  5. Virus scan via ClamAV (pyclamd) or VirusTotal API, configurable via VIRUS_SCAN_BACKEND

Returns simple (bool, str) / (status_str, detail_str) tuples — never raises.
"""

import hashlib
import zipfile
from pathlib import Path
from typing import Tuple

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile

# ─────────────────────────────────────────────────────────────────────────────
# Config helpers
# ─────────────────────────────────────────────────────────────────────────────

_MB = 1024 * 1024

INNER_EXTENSIONS: dict = {
    "fl_studio": {".flp"},
    "ableton": {".als"},
    "logic": {".logicx", ".logic"},
}


def _max_bytes() -> int:
    return int(getattr(settings, "DAW_PROJECT_MAX_SIZE_MB", 500)) * _MB


# ─────────────────────────────────────────────────────────────────────────────
# Upload validation
# ─────────────────────────────────────────────────────────────────────────────


def validate_upload(file: UploadedFile, daw_type: str) -> Tuple[bool, str]:
    """
    Validate a DAW project zip upload.
    Returns ``(True, "")`` on success, ``(False, error_message)`` on failure.
    """
    # 1. Size
    if file.size is not None and file.size > _max_bytes():
        max_mb = getattr(settings, "DAW_PROJECT_MAX_SIZE_MB", 500)
        return False, f"File exceeds the {max_mb} MB upload limit."

    # 2. Extension
    suffix = Path(file.name).suffix.lower()
    if suffix != ".zip":
        return False, f"Only .zip files are accepted (got {suffix!r})."

    # 3. Zip integrity, inner file presence, zip-slip
    try:
        file.seek(0)
        with zipfile.ZipFile(file, "r") as zf:
            names = zf.namelist()

            if not names:
                return False, "Zip file is empty."

            # Zip-slip guard
            for name in names:
                if name.startswith("/") or ".." in name.split("/"):
                    return False, f"Zip contains unsafe path: {name!r}"

            # Inner extension check
            expected = INNER_EXTENSIONS.get(daw_type, set())
            if expected:
                has_match = any(
                    any(n.lower().endswith(ext) for ext in expected)
                    for n in names
                )
                if not has_match:
                    ext_list = ", ".join(sorted(expected))
                    return (
                        False,
                        f"Zip does not contain a {daw_type} project file "
                        f"(expected: {ext_list}).",
                    )
    except zipfile.BadZipFile:
        return False, "Uploaded file is not a valid zip archive."
    finally:
        file.seek(0)

    return True, ""


# ─────────────────────────────────────────────────────────────────────────────
# Virus scanning
# ─────────────────────────────────────────────────────────────────────────────


def run_virus_scan(file_path: str) -> Tuple[str, str]:
    """
    Scan *file_path* for malware.

    Returns ``(status, detail)`` where status is one of:
    ``"clean"`` | ``"infected"`` | ``"skipped"`` | ``"error"``

    Configure via ``settings.VIRUS_SCAN_BACKEND``:
      - ``"none"``        — skip scanning (default / dev)
      - ``"clamav"``      — use ClamAV daemon via pyclamd
      - ``"virustotal"``  — use VirusTotal v3 API
    """
    if not file_path:
        return "skipped", "No file path available (S3 remote storage — scan skipped)."

    backend = getattr(settings, "VIRUS_SCAN_BACKEND", "none").lower()

    if backend == "clamav":
        return _scan_clamav(file_path)
    if backend == "virustotal":
        return _scan_virustotal(file_path)

    return "skipped", "Virus scanning disabled (VIRUS_SCAN_BACKEND=none)."


# ── ClamAV ────────────────────────────────────────────────────────────────────


def _scan_clamav(file_path: str) -> Tuple[str, str]:
    try:
        import pyclamd  # type: ignore

        host = getattr(settings, "CLAMAV_HOST", "localhost")
        port = int(getattr(settings, "CLAMAV_PORT", 3310))
        cd = pyclamd.ClamdNetworkSocket(host=host, port=port)

        if not cd.ping():
            return "error", f"ClamAV daemon not reachable at {host}:{port}."

        result = cd.scan_file(file_path)
        if result is None:
            return "clean", "ClamAV: no threats found."

        # result = {"/path/to/file": ("FOUND", "Threat.Name")}
        threat = list(result.values())[0]
        return "infected", f"ClamAV: {threat[1]}"

    except ImportError:
        return "error", "pyclamd is not installed. Run: pip install pyclamd"
    except Exception as exc:
        return "error", f"ClamAV scan error: {exc}"


# ── VirusTotal ────────────────────────────────────────────────────────────────


def _scan_virustotal(file_path: str) -> Tuple[str, str]:
    try:
        import requests  # type: ignore

        api_key = getattr(settings, "VIRUSTOTAL_API_KEY", "")
        if not api_key:
            return "skipped", "VIRUSTOTAL_API_KEY not configured."

        headers = {"x-apikey": api_key}

        # 1. Check by hash first (avoids re-uploading known files)
        with open(file_path, "rb") as f:
            sha256 = hashlib.sha256(f.read()).hexdigest()

        resp = requests.get(
            f"https://www.virustotal.com/api/v3/files/{sha256}",
            headers=headers,
            timeout=15,
        )
        if resp.status_code == 200:
            stats = (
                resp.json()
                .get("data", {})
                .get("attributes", {})
                .get("last_analysis_stats", {})
            )
            malicious = stats.get("malicious", 0)
            if malicious > 0:
                return "infected", f"VirusTotal: {malicious} engine(s) flagged this file."
            return (
                "clean",
                f"VirusTotal: {stats.get('harmless', 0)} clean, 0 malicious.",
            )

        # 2. Hash unknown — upload for analysis
        with open(file_path, "rb") as f:
            up = requests.post(
                "https://www.virustotal.com/api/v3/files",
                headers=headers,
                files={"file": f},
                timeout=120,
            )
        if up.status_code == 200:
            return (
                "pending",
                "VirusTotal: file submitted for analysis. "
                "Re-check scan status after a few minutes.",
            )
        return "error", f"VirusTotal upload failed (HTTP {up.status_code})."

    except ImportError:
        return "error", "requests library not available for VirusTotal scan."
    except Exception as exc:
        return "error", f"VirusTotal scan error: {exc}"
