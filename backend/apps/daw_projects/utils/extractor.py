"""
DAW project metadata extractor.

Supports:
  FL Studio  (.flp)  — binary format, reads header + events for BPM / time-sig / version
  Ableton    (.als)  — gzip-compressed XML, reads Tempo, time-sig, track counts
  Logic Pro  (.logicx) — directory bundle (limited: file listing + plist probe)

All extractors receive raw bytes and return a plain dict.
Errors are surfaced as an "error" key — they never raise.
"""

import gzip
import struct
import traceback
import xml.etree.ElementTree as ET
import zipfile
from typing import Any, Dict

# ─────────────────────────────────────────────────────────────────────────────
# Public entry point
# ─────────────────────────────────────────────────────────────────────────────

ALLOWED_INNER_EXTENSIONS: Dict[str, list] = {
    "fl_studio": [".flp"],
    "ableton": [".als"],
    "logic": [".logicx", ".logic"],
}


def extract_metadata_from_zip(zip_path: str, daw_type: str) -> Dict[str, Any]:
    """
    Open the uploaded zip file and extract DAW-specific metadata.

    Returns a dict; never raises — errors go into ``meta["error"]``.
    """
    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            exts = ALLOWED_INNER_EXTENSIONS.get(daw_type, [])
            names = zf.namelist()

            candidates = [
                n for n in names if any(n.lower().endswith(ext) for ext in exts)
            ]

            if not candidates:
                return {
                    "error": (
                        f"No {daw_type} project file found inside zip "
                        f"(looked for: {', '.join(exts)})."
                    ),
                    "zip_entries": names[:40],
                }

            main_file = candidates[0]
            meta: Dict[str, Any] = {
                "inner_filename": main_file,
                "zip_entry_count": len(names),
            }

            raw = zf.read(main_file)

            if daw_type == "fl_studio":
                meta.update(_parse_flp(raw))
            elif daw_type == "ableton":
                meta.update(_parse_als(raw))
            elif daw_type == "logic":
                meta.update(_parse_logicx(zf, main_file))

            return meta

    except zipfile.BadZipFile:
        return {"error": "Uploaded file is not a valid zip archive."}
    except Exception:
        return {
            "error": "Metadata extraction failed.",
            "detail": traceback.format_exc(limit=4),
        }


# ─────────────────────────────────────────────────────────────────────────────
# FL Studio (.flp) parser
# ─────────────────────────────────────────────────────────────────────────────

_FLP_MAGIC = b"FLhd"

# DWORD event IDs (128-191 range → 4-byte value)
_EV_TEMPO_INT = 156       # BPM as integer (older FL)
_EV_TEMPO_FLOAT = 222     # BPM packed as IEEE 754 float (newer FL)
# BYTE event IDs (0-63 range → 1-byte value)
_EV_TIME_SIG_NUM = 17
_EV_TIME_SIG_DEN = 18
# TEXT event IDs (192+ range → varint length + bytes)
_EV_VERSION = 199         # FL Studio version string


def _parse_flp(data: bytes) -> Dict[str, Any]:
    meta: Dict[str, Any] = {"format": "FL Studio (.flp)"}

    if len(data) < 8 or data[:4] != _FLP_MAGIC:
        return {**meta, "error": "Invalid FL Studio file (bad magic bytes)."}

    offset = 4
    hdr_len = struct.unpack_from("<I", data, offset)[0]
    offset += 4

    if hdr_len >= 2:
        meta["fl_format"] = struct.unpack_from("<H", data, offset)[0]
    if hdr_len >= 4:
        meta["channel_count"] = struct.unpack_from("<H", data, offset + 2)[0]
    if hdr_len >= 6:
        meta["ppq"] = struct.unpack_from("<H", data, offset + 4)[0]
    offset += hdr_len

    # Locate FLdt chunk
    if offset + 8 > len(data) or data[offset : offset + 4] != b"FLdt":
        return meta

    dt_len = struct.unpack_from("<I", data, offset + 4)[0]
    offset += 8
    end = min(offset + dt_len, len(data))

    bpm_candidates: list = []
    time_sig_num = None
    time_sig_den = None

    while offset < end:
        if offset >= len(data):
            break
        ev_id = data[offset]
        offset += 1

        if ev_id < 64:  # byte event
            if offset >= end:
                break
            val = data[offset]
            offset += 1
            if ev_id == _EV_TIME_SIG_NUM:
                time_sig_num = val
            elif ev_id == _EV_TIME_SIG_DEN:
                time_sig_den = val

        elif ev_id < 128:  # word event (2 bytes)
            if offset + 2 > end:
                break
            offset += 2

        elif ev_id < 192:  # dword event (4 bytes)
            if offset + 4 > end:
                break
            val = struct.unpack_from("<I", data, offset)[0]
            offset += 4

            if ev_id == _EV_TEMPO_INT:
                if 20 <= val <= 999:
                    bpm_candidates.append(("int", val))
            elif ev_id == _EV_TEMPO_FLOAT:
                try:
                    bpm_f = struct.unpack("<f", struct.pack("<I", val))[0]
                    if 20.0 <= bpm_f <= 999.0:
                        bpm_candidates.append(("float", round(bpm_f, 2)))
                except Exception:
                    pass

        else:  # text / data event — varint-prefixed length
            var_len = 0
            shift = 0
            while offset < end:
                b = data[offset]
                offset += 1
                var_len |= (b & 0x7F) << shift
                shift += 7
                if not (b & 0x80):
                    break

            payload = data[offset : offset + var_len]
            offset += var_len

            if ev_id == _EV_VERSION and payload:
                try:
                    # Newer FL uses UTF-16-LE; older uses Latin-1
                    if len(payload) > 1 and payload[1] == 0:
                        decoded = payload.decode("utf-16-le").rstrip("\x00")
                    else:
                        decoded = payload.decode("latin-1").rstrip("\x00").strip()
                    if decoded:
                        meta["daw_version"] = f"FL Studio {decoded}"
                except Exception:
                    pass

    # Pick best BPM value (prefer float for accuracy)
    if bpm_candidates:
        floats = [v for t, v in bpm_candidates if t == "float"]
        ints = [v for t, v in bpm_candidates if t == "int"]
        meta["bpm"] = floats[-1] if floats else ints[-1]

    if time_sig_num is not None:
        meta["time_signature_numerator"] = time_sig_num
    if time_sig_den is not None:
        meta["time_signature_denominator"] = time_sig_den

    return meta


# ─────────────────────────────────────────────────────────────────────────────
# Ableton Live (.als) parser
# ─────────────────────────────────────────────────────────────────────────────


def _parse_als(data: bytes) -> Dict[str, Any]:
    meta: Dict[str, Any] = {"format": "Ableton Live (.als)"}

    try:
        xml_data = gzip.decompress(data)
    except Exception as exc:
        return {**meta, "error": f"Failed to decompress .als (expected gzip): {exc}"}

    try:
        root = ET.fromstring(xml_data)
    except ET.ParseError as exc:
        return {**meta, "error": f"XML parse error: {exc}"}

    # DAW version from root attributes
    major = root.get("MajorVersion", "")
    minor = root.get("MinorVersion", "")
    creator = root.get("Creator", "")
    if major:
        meta["daw_version"] = f"Ableton Live {major}.{minor}".strip()
    if creator:
        meta["creator"] = creator

    # Tempo
    tempo_el = root.find(".//Tempo/Manual")
    if tempo_el is not None:
        try:
            meta["bpm"] = round(float(tempo_el.get("Value", 0)), 2)
        except (ValueError, TypeError):
            pass

    # Time signature
    for xml_key, meta_key in (
        (".//TimeSignature/TimeSignatureNumerator", "time_signature_numerator"),
        (".//TimeSignature/TimeSignatureDenominator", "time_signature_denominator"),
    ):
        el = root.find(xml_key)
        if el is not None:
            try:
                meta[meta_key] = int(el.get("Value", 4))
            except (ValueError, TypeError):
                pass

    # Tracks
    midi = root.findall(".//Tracks/MidiTrack")
    audio = root.findall(".//Tracks/AudioTrack")
    returns = root.findall(".//Tracks/ReturnTrack")
    meta["midi_track_count"] = len(midi)
    meta["audio_track_count"] = len(audio)
    meta["return_track_count"] = len(returns)
    meta["total_track_count"] = len(midi) + len(audio)

    # Scenes
    scenes = root.findall(".//Scenes/Scene")
    meta["scene_count"] = len(scenes)

    # Sample references
    samples = root.findall(".//SampleRef/FileRef/Name")
    if samples:
        meta["sample_count"] = len(samples)

    return meta


# ─────────────────────────────────────────────────────────────────────────────
# Logic Pro (.logicx) parser
# ─────────────────────────────────────────────────────────────────────────────


def _parse_logicx(zf: zipfile.ZipFile, logicx_entry: str) -> Dict[str, Any]:
    """
    Logic Pro .logicx bundles are macOS directory bundles.  When the producer
    zips the .logicx, its contents become entries like:
        MyProject.logicx/
        MyProject.logicx/ProjectData
        MyProject.logicx/Media/...

    We look for the ProjectData file and try to read it.
    Binary plists (bplist00) are noted but not fully parsed (would require a
    full plist parser).  XML plists are parsed for tempo / track info.
    """
    meta: Dict[str, Any] = {"format": "Logic Pro (.logicx)"}

    # Determine the bundle prefix inside the zip
    prefix = logicx_entry if logicx_entry.endswith("/") else logicx_entry + "/"
    bundle_files = [n for n in zf.namelist() if n.startswith(prefix)]
    meta["bundle_file_count"] = len(bundle_files)

    # Categorise media files
    media_exts = {".wav", ".aif", ".aiff", ".mp3", ".m4a", ".caf"}
    meta["media_file_count"] = sum(
        1 for n in bundle_files if any(n.lower().endswith(e) for e in media_exts)
    )

    # Locate ProjectData (main binary/XML plist)
    for candidate in bundle_files:
        name_lower = candidate.lower()
        if name_lower.endswith("/projectdata") or name_lower == prefix.lower() + "projectdata":
            try:
                raw = zf.read(candidate)
                meta["project_data_size_bytes"] = len(raw)
                if raw[:8] == b"bplist00":
                    meta["project_data_format"] = "binary_plist"
                    meta["note"] = (
                        "Logic Pro binary plist detected. "
                        "Full parsing requires a plist library (future enhancement)."
                    )
                    # Attempt to extract strings from the binary plist heuristically
                    _probe_bplist_strings(raw, meta)
                elif raw[:5] == b"<?xml":
                    meta["project_data_format"] = "xml_plist"
                    _parse_logic_xml_plist(raw, meta)
            except Exception:
                pass
            break

    return meta


def _probe_bplist_strings(data: bytes, meta: Dict[str, Any]) -> None:
    """
    Heuristic: scan a binary plist for UTF-8 strings that look like
    tempo / time-signature values without a full bplist parser.
    """
    # Look for "Tempo" key followed by a float-like value nearby
    # This is best-effort and will miss many values
    import re

    text = data.decode("latin-1", errors="replace")
    # Tempo heuristic: "Tempo" appears near a 3-digit number
    m = re.search(r"Tempo.{0,16}?(\d{2,3}(?:\.\d+)?)", text)
    if m:
        try:
            bpm = float(m.group(1))
            if 20 <= bpm <= 999:
                meta["bpm_estimate"] = bpm
                meta["bpm_note"] = "Heuristic estimate from binary plist — may be inaccurate."
        except ValueError:
            pass


def _parse_logic_xml_plist(raw: bytes, meta: Dict[str, Any]) -> None:
    """Parse an XML-format Apple property list for Logic metadata."""
    try:
        root = ET.fromstring(raw)
        # Apple plist: <dict> contains alternating <key> and value elements
        dict_el = root.find("dict")
        if dict_el is None:
            return
        children = list(dict_el)
        for i, child in enumerate(children):
            if child.tag == "key" and i + 1 < len(children):
                value_el = children[i + 1]
                key_text = child.text or ""
                if key_text.lower() == "tempo" and value_el.tag in ("real", "integer"):
                    try:
                        meta["bpm"] = float(value_el.text or 0)
                    except ValueError:
                        pass
                elif key_text.lower() in ("numerator", "timesignaturenum"):
                    try:
                        meta["time_signature_numerator"] = int(value_el.text or 4)
                    except ValueError:
                        pass
                elif key_text.lower() in ("denominator", "timesignatureden"):
                    try:
                        meta["time_signature_denominator"] = int(value_el.text or 4)
                    except ValueError:
                        pass
    except ET.ParseError:
        pass
