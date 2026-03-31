# DAW Project Management System

**Mitchell Beats** now includes a comprehensive **DAW (Digital Audio Workstation) project management system** for musicians, producers, and collaborators to upload, version, and organize their project files.

## Features

### Supported DAWs

- **FL Studio** (.flp)
- **Ableton Live** (.als)
- **Logic Pro** (.logicx)

### Core Capabilities

1. **Project Management**
   - Create private or public DAW projects
   - Organize by title, description, and DAW type
   - Optional linking to published Beats

2. **Version Control**
   - Upload versioned project zips (auto-incremented versions)
   - Track original filenames, upload metadata, and changelogs
   - Download specific versions
   - Metadata diff between versions (e.g., BPM changes)

3. **Metadata Extraction** (Automatic)
   - **FL Studio**: BPM, time signature, DAW version, channel/PPQ info
   - **Ableton Live**: Tempo, time sig, track counts (MIDI/audio/returns), sample refs
   - **Logic Pro**: Estimated BPM (heuristic from binary plist), media file counts

4. **Security**
   - File size limits (default: 500 MB, configurable)
   - Zip-slip path traversal protection
   - Virus scanning support:
     - **ClamAV** (local daemon via pyclamd)
     - **VirusTotal** (cloud API v3)
     - **None** (skip; default for dev)

5. **Collaboration** (Future)
   - Invite other users as Viewer, Editor, or Admin
   - Role-based permissions for uploads and downloads
   - Audit trail of who invited whom

## API Endpoints

### Projects

```
GET    /api/daw/projects/               # List (auth: owner + public)
POST   /api/daw/projects/               # Create (auth required)
GET    /api/daw/projects/<id>/          # Retrieve
PATCH  /api/daw/projects/<id>/          # Update (owner only)
DELETE /api/daw/projects/<id>/          # Delete (owner only)
```

### Versions

```
GET    /api/daw/projects/<proj_id>/versions/                    # List versions
POST   /api/daw/projects/<proj_id>/versions/                    # Upload new version (multipart)
GET    /api/daw/projects/<proj_id>/versions/<ver_id>/           # Retrieve version metadata
GET    /api/daw/projects/<proj_id>/versions/<ver_id>/download/  # Download version file
GET    /api/daw/projects/<proj_id>/versions/diff/               # Diff metadata (query: from, to)
```

### Collaborators

```
GET    /api/daw/projects/<proj_id>/collaborators/               # List collaborators
POST   /api/daw/projects/<proj_id>/collaborators/               # Invite (owner only)
PATCH  /api/daw/projects/<proj_id>/collaborators/<collab_id>/   # Update role (owner only)
DELETE /api/daw/projects/<proj_id>/collaborators/<collab_id>/   # Remove (owner or self)
```

## Usage Examples

### Create a Project

```bash
curl -X POST http://localhost:8000/api/daw/projects/ \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Summer Vibes Beat",
    "description": "Tropical house track in progress",
    "daw_type": "ableton",
    "is_public": false
  }'
```

**Response (201)**:
```json
{
  "id": 1,
  "title": "Summer Vibes Beat",
  "description": "Tropical house track in progress",
  "daw_type": "ableton",
  "is_public": false,
  "owner": 5,
  "owner_username": "producer1",
  "version_count": 0,
  "latest_version": null,
  "created_at": "2026-03-24T10:30:00Z",
  "updated_at": "2026-03-24T10:30:00Z"
}
```

### Upload a Version

```bash
curl -X POST http://localhost:8000/api/daw/projects/1/versions/ \
  -H "Authorization: Bearer <TOKEN>" \
  -F "file=@Summer_Vibes_v1.zip" \
  -F "changelog=Initial version with drums and bass"
```

**Response (201)**:
```json
{
  "id": 42,
  "version_number": 1,
  "original_filename": "Summer_Vibes_v1.zip",
  "file_size": 15728640,
  "file_size_mb": 15.0,
  "metadata": {
    "format": "Ableton Live (.als)",
    "inner_filename": "Summer Vibes.als",
    "daw_version": "Ableton Live 12.0",
    "bpm": 125.5,
    "time_signature_numerator": 4,
    "time_signature_denominator": 4,
    "midi_track_count": 5,
    "audio_track_count": 2,
    "return_track_count": 1,
    "total_track_count": 7,
    "scene_count": 8,
    "sample_count": 12
  },
  "virus_scan_status": "clean",
  "virus_scan_result": "ClamAV: no threats found.",
  "changelog": "Initial version with drums and bass",
  "uploaded_by": 5,
  "uploaded_by_username": "producer1",
  "created_at": "2026-03-24T10:35:00Z",
  "download_url": "http://localhost:8000/api/daw/projects/1/versions/42/download/"
}
```

### Download a Version

```bash
curl -X GET http://localhost:8000/api/daw/projects/1/versions/42/download/ \
  -H "Authorization: Bearer <TOKEN>" \
  -o Summer_Vibes_v1.zip
```

### Compare Metadata Between Versions

```bash
curl -X GET "http://localhost:8000/api/daw/projects/1/versions/diff/?from=1&to=2" \
  -H "Authorization: Bearer <TOKEN>"
```

**Response**:
```json
{
  "from_version": 1,
  "to_version": 2,
  "changes": {
    "bpm": {"from": 125.5, "to": 128.0},
    "scene_count": {"from": 8, "to": 10}
  },
  "unchanged_keys": [
    "daw_version",
    "format",
    "midi_track_count",
    "time_signature_denominator",
    "time_signature_numerator",
    "total_track_count"
  ]
}
```

## Configuration

### Django Settings

Add to your `.env` file:

```bash
# DAW project uploads (sizes in MB)
DAW_PROJECT_MAX_SIZE_MB=500

# Virus scanning backend: "none" | "clamav" | "virustotal"
VIRUS_SCAN_BACKEND=none

# VirusTotal API (only if VIRUS_SCAN_BACKEND=virustotal)
VIRUSTOTAL_API_KEY=

# ClamAV daemon settings (only if VIRUS_SCAN_BACKEND=clamav)
CLAMAV_HOST=localhost
CLAMAV_PORT=3310
```

### ClamAV Setup (Optional)

For local development with ClamAV:

```bash
# macOS (via Homebrew)
brew install clamav
brew services start clamav-daemon

# Or Docker
docker run -d --name clamav \
  -p 3310:3310 \
  clamav/clamav:latest
```

Then install the Python client:

```bash
pip install pyclamd
```

### VirusTotal Setup (Optional)

Get an API key from [VirusTotal](https://www.virustotal.com/gui/sign-up).  
Set `VIRUS_SCAN_BACKEND=virustotal` and `VIRUSTOTAL_API_KEY=your_key` in `.env`.

## Data Models

### DAWProject

- **owner** (FK to User): Project owner
- **title** (str): Project title
- **description** (text): Optional notes
- **daw_type** (choice): fl_studio | ableton | logic
- **is_public** (bool): Visibility to other users
- **beat** (FK to Beat, optional): Link to a published Beat
- **created_at / updated_at** (datetime): Timestamps

### ProjectVersion

- **project** (FK to DAWProject): Parent project
- **version_number** (int): Auto-incremented per project
- **file** (file): The zipped project
- **file_size** (int): Size in bytes
- **original_filename** (str): Name at upload
- **metadata** (JSON): Extracted DAW metadata
- **virus_scan_status** (choice): pending | clean | infected | skipped | error
- **virus_scan_result** (text): Raw scanner output
- **changelog** (text): Optional release notes
- **uploaded_by** (FK to User): Who uploaded
- **created_at** (datetime): Upload timestamp

### ProjectCollaborator

- **project** (FK to DAWProject): Project
- **user** (FK to User): Collaborator
- **role** (choice): viewer | editor | admin
- **invited_by** (FK to User): Who sent the invite
- **created_at** (datetime): Invite timestamp

## Permissions Model

| Action | Owner | Editor Collaborator | Viewer Collaborator | Public Access |
|--------|-------|---------------------|---------------------|---------------|
| View project | ✓ | ✓ (if allowed) | ✓ (if allowed) | ✓ (if public) |
| Update project | ✓ | ✗ | ✗ | ✗ |
| Upload version | ✓ | ✓ | ✗ | ✗ |
| Download version | ✓ | ✓ | ✓ | ✓ (if public) |
| Invite collaborators | ✓ | ✗ | ✗ | ✗ |
| Remove collaborators | ✓ | ✗ | ✗ | ✗ |

## Browser Extension (Future)

A companion browser extension can be developed to:
1. Detect when a user exports a project from their DAW
2. Automatically upload to Mitchell Beats
3. Populate version notes with timestamp and DAW state info

See [/docs/browser-extension-design.md](./browser-extension-design.md) for future planning.

## Metadata Extraction Details

### FL Studio (.flp)

Reads the FLhd (header) and FLdt (data) chunks to extract:
- **BPM**: Event ID 156 (int) or 222 (float)
- **Time signature**: Event IDs 17 (numerator) and 18 (denominator)
- **Version**: Event ID 199 (version string)
- **Channel count / PPQ**: From header

### Ableton Live (.als)

Gzip-decompresses the file and parses the XML plist:
- **Tempo**: `//Tempo/Manual/@Value`
- **Time signature**: `//TimeSignature/{Numerator,Denominator}/@Value`
- **Tracks**: Counts `MidiTrack`, `AudioTrack`, `ReturnTrack` elements
- **Scenes**: Counts `Scene` elements
- **Samples**: Counts `SampleRef` entries

### Logic Pro (.logicx)

A `.logicx` is a macOS bundle (when zipped, contains `ProjectData` and `Media/`):
- **ProjectData format**: Attempts to detect binary plist (bplist00) vs. XML plist
- **Binary plist**: Uses heuristic string scanning for "Tempo" and BPM values (approximate)
- **XML plist**: Parses for `<key>Tempo</key>` entries and time signature
- **Media**: Counts .wav, .aif, .mp3, .m4a, .caf files

## Error Handling

| Scenario | HTTP Status | Response |
|----------|-------------|----------|
| Invalid zip format | 400 | `{"detail": "...is not a valid zip archive"}` |
| Missing inner project file | 400 | `{"detail": "No fl_studio project file found..."}` |
| File size exceeded | 400 | `{"detail": "File exceeds the 500 MB limit"}` |
| Virus detected | 400 | `{"detail": "Upload rejected — virus detected..."}` |
| Unauthorized upload | 403 | `{"detail": "You do not have permission..."}` |
| Project not found | 404 | `{"detail": "Not found"}` |

## Testing

### Sample Upload via cURL

```bash
# 1. Create a project
curl -X POST http://localhost:8000/api/daw/projects/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Project",
    "daw_type": "fl_studio",
    "is_public": false
  }'

# 2. Mock upload a small FL Studio project (create a dummy zip)
zip -r TestProject.zip TestProject.flp
curl -X POST http://localhost:8000/api/daw/projects/1/versions/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@TestProject.zip" \
  -F "changelog=v1"
```

## Performance Considerations

1. **Large file uploads**: Consider adding Celery task workers for background virus scanning and metadata extraction (currently inline).
2. **S3 storage**: Remote files won't be scanned locally — consider implementing webhooks to VirusTotal for async results.
3. **Metadata caching**: Extraction is done per-version; results stored as JSON so no re-parsing on retrieval.
4. **Index on version_number**: Already constrained (unique per project).

## Future Enhancements

- [ ] Async virus scanning via Celery
- [ ] Browser extension for direct DAW export
- [ ] Branching/forking projects
- [ ] Project templates
- [ ] Drag-drop UI for direct zip uploads
- [ ] Real-time collaboration via WebSockets (Channels already configured)
- [ ] Automatic project thumbnails/previews
