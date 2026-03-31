# DAW Projects — Quick Start Guide

## What This System Does

Allows musicians to upload, version, and manage their DAW project files (FL Studio, Ableton Live, Logic Pro) with automatic metadata extraction, virus scanning, and collaboration support.

## Quick Navigation

| Component | Location | Purpose |
|-----------|----------|---------|
| **Backend** | `backend/apps/daw_projects/` | REST API, data models, metadata extraction |
| **Frontend** | `frontend/pages/daw/` | UI for projects & uploads |
| **API Docs** | `http://localhost:8000/api/docs/` (while running) | Full endpoint reference |
| **Full Docs** | `docs/daw-projects.md` | Comprehensive guide |
| **Summary** | `docs/DAW_IMPLEMENTATION_SUMMARY.md` | Architecture & features |

## 5-Minute Setup

### 1. Start Django dev server
```bash
# Terminal 1
python3 backend/manage.py runserver
```

### 2. Start Next.js dev server
```bash
# Terminal 2
npm --prefix frontend run dev
```

### 3. Create a test user
```bash
# Terminal 3
python3 backend/manage.py createsuperuser
```

### 4. Open the app
- **Frontend**: `http://localhost:3000`
- **Admin**: `http://localhost:8000/admin`
- **API Docs**: `http://localhost:8000/api/docs/`

## Main Endpoints

### Projects
```
GET    /api/daw/projects/              List all projects (or owned + public)
POST   /api/daw/projects/              Create a new project
GET    /api/daw/projects/<id>/         Get project details
PATCH  /api/daw/projects/<id>/         Update (owner only)
DELETE /api/daw/projects/<id>/         Delete (owner only)
```

### Versions
```
GET    /api/daw/projects/<id>/versions/                List versions
POST   /api/daw/projects/<id>/versions/                Upload new version
GET    /api/daw/projects/<id>/versions/<v_id>/        Get version metadata
GET    /api/daw/projects/<id>/versions/<v_id>/download/   Download file
GET    /api/daw/projects/<id>/versions/diff/           Diff metadata (params: from, to)
```

### Collaborators
```
GET    /api/daw/projects/<id>/collaborators/          List collaborators
POST   /api/daw/projects/<id>/collaborators/          Add collaborator (owner only)
PATCH  /api/daw/projects/<id>/collaborators/<c_id>/   Change role (owner only)
DELETE /api/daw/projects/<id>/collaborators/<c_id>/   Remove (owner or self)
```

## Frontend Pages

| Route | File | What It Does |
|-------|------|-------------|
| `/daw` | `pages/daw/index.tsx` | List your projects; create new ones |
| `/daw/<id>` | `pages/daw/[id].tsx` | View project; upload versions; see metadata |

## Common Tasks

### Create a Project Programmatically
```bash
curl -X POST http://localhost:8000/api/daw/projects/ \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Beat",
    "description": "In progress",
    "daw_type": "ableton",
    "is_public": false
  }'
```

### Upload a Version
```bash
# 1. Create a zip containing your DAW project
zip -r myproject.zip MyProject.als

# 2. Upload
curl -X POST http://localhost:8000/api/daw/projects/1/versions/ \
  -H "Authorization: Bearer <TOKEN>" \
  -F "file=@myproject.zip" \
  -F "changelog=Added drums"
```

### Compare Versions
```bash
curl -X GET "http://localhost:8000/api/daw/projects/1/versions/diff/?from=1&to=2" \
  -H "Authorization: Bearer <TOKEN>"
```

## Configuration Options

**In `.env`**:
```bash
# File size limit (MB)
DAW_PROJECT_MAX_SIZE_MB=500

# Virus scanner: "none" | "clamav" | "virustotal"
VIRUS_SCAN_BACKEND=none

# If using VirusTotal:
VIRUSTOTAL_API_KEY=your_key_here

# If using ClamAV:
CLAMAV_HOST=localhost
CLAMAV_PORT=3310
```

## Metadata Extracted

Automatically, per upload:

**FL Studio (.flp)**:
- BPM, time signature, version, channel count, PPQ

**Ableton Live (.als)**:
- Tempo, time signature, MIDI/audio/return track counts, scenes, samples

**Logic Pro (.logicx)**:
- Estimated BPM (heuristic), media file count

See `backend/apps/daw_projects/utils/extractor.py` for details.

## Virus Scanning

**Development** (default, no scanning):
```python
VIRUS_SCAN_BACKEND=none
```

**With ClamAV** (local daemon):
```bash
# Install & start
brew install clamav && brew services start clamav-daemon

# In .env:
VIRUS_SCAN_BACKEND=clamav
CLAMAV_HOST=localhost
CLAMAV_PORT=3310

# Install Python client:
pip install pyclamd
```

**With VirusTotal** (cloud API):
```bash
# Get free API key from virustotal.com
# In .env:
VIRUS_SCAN_BACKEND=virustotal
VIRUSTOTAL_API_KEY=your_key_here
```

## Data Models at a Glance

**DAWProject**
- Owner, title, description, DAW type, public flag, linked Beat (optional)

**ProjectVersion**
- Version number (auto), file, filename, size, metadata (JSON), scan status, changelog, uploader

**ProjectCollaborator**
- User, role (viewer/editor/admin), invited by, timestamp

## Permissions

| User Type | Can View | Can Upload | Can Invite |
|-----------|----------|-----------|-----------|
| Owner | ✓ | ✓ | ✓ |
| Editor Collaborator | ✓ | ✓ | ✗ |
| Viewer Collaborator | ✓ | ✗ | ✗ |
| Public (anyone) | ✓ (if public) | ✗ | ✗ |

## Troubleshooting

**"File is not a valid zip"**
- Ensure outer container is .zip (not .flp, .als, or .logicx directly)

**"No fl_studio project file found inside zip"**
- Zip must contain the actual DAW file (.flp, .als, .logicx)
- Check that it wasn't extracted; you need nested structure

**"Virus detected"**
- If using ClamAV/VirusTotal, either:
  - The file genuinely has malware (unlikely for project files)
  - It's a false positive; whitelist it
  - Set `VIRUS_SCAN_BACKEND=none` for local dev

**"Permission denied"**
- You must be the project owner to delete/upload new versions
- Collaborators with "editor" role can upload, "viewer" cannot

## Next Steps

1. **Try the UI**: Go to `/daw`, create a project, upload a test zip
2. **Read full docs**: `docs/daw-projects.md`
3. **Extend it**: Add collaborator invites, branching, comments, etc.
4. **Deploy**: Configure virus scanning for production

## Key Files

- **Models**: `backend/apps/daw_projects/models.py`
- **API**: `backend/apps/daw_projects/views.py`
- **Metadata**: `backend/apps/daw_projects/utils/extractor.py`
- **Security**: `backend/apps/daw_projects/utils/security.py`
- **Frontend**: `frontend/pages/daw/` + `frontend/lib/api.ts`

## Support

- Django admin for data inspection: `http://localhost:8000/admin`
- API schema: `http://localhost:8000/api/docs/`
- Logs: Check terminal output during requests
