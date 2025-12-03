<p align="center">
  <img src="public/logo/logo.png" alt="Apex Editor Logo" width="200" height="200">
</p>

<h1 align="center">Apex Editor</h1>

<p align="center">
  <strong>Professional Video Editor for Desktop & Web</strong>
  <br>
  Create, edit, and export stunning videos with ease.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue" alt="Platform">
  <img src="https://img.shields.io/badge/Version-0.1.0-green" alt="Version">
  <img src="https://img.shields.io/badge/License-MIT-yellow" alt="License">
</p>

<p align="center">
  <a href="#-quick-install">Quick Install</a> •
  <a href="#-features">Features</a> •
  <a href="#-development">Development</a> •
  <a href="#-tech-stack">Tech Stack</a>
</p>

---

## 🚀 Quick Install

### Windows (One-Click Install)

**Option 1:** Run the installer script
```batch
# Double-click install.bat or run in command prompt:
install.bat
```

**Option 2:** Manual install
```bash
pnpm install
pnpm electron:build:win
# Run the installer from dist/Apex-Editor-Setup-0.1.0.exe
```

### macOS
```bash
pnpm install
pnpm electron:build:mac
# Open dist/Apex-Editor-0.1.0-*.dmg
```

### Linux
```bash
pnpm install
pnpm electron:build:linux
# Run dist/Apex-Editor-0.1.0.AppImage
```

### Web Version (Development)
```bash
pnpm install
pnpm dev
# Open http://localhost:3000
```

---

## ✨ Features

### Core Editing
- **Multi-Track Timeline** - Drag-and-drop with unlimited video/audio tracks
- **Precision Trimming** - Frame-accurate editing with ripple, slip, and slide tools
- **Real-time Preview** - Instant playback of your edits
- **Keyboard Shortcuts** - Professional shortcuts (J/K/L shuttle, V/C/H tools)

### Color Grading
- **Color Wheels** - 3-way color correction (Shadows, Midtones, Highlights)
- **RGB Curves** - Fine-tune individual color channels
- **HSL Controls** - 8-zone hue/saturation/luminance adjustments
- **LUT Support** - Import and apply .cube LUTs

### AI-Powered Features
- **Auto-Cut Silence** - Automatically detect and remove silent portions
- **Smart Crop** - AI-powered subject tracking
- **Scene Detection** - Auto-split at scene changes
- **AI Voice Generation** - Text-to-speech with ElevenLabs integration
- **Auto Captions** - Generate captions with transcription

### Multi-Cam Editing
- **Audio Sync** - Automatic waveform-based synchronization
- **Live Preview** - 2x2, 3x3, 4x4 grid layouts
- **Angle Switching** - Quick switch with keys 1-9
- **Cut Recording** - Record edits during playback

### Templates & Graphics
- **Motion Templates** - Intros, outros, lower thirds, title cards
- **Text Animations** - 50+ animation presets
- **Shapes & Stickers** - Built-in graphics library
- **Custom Templates** - Create and save your own

### Export Options
- **Multiple Formats** - MP4, WebM, MOV, ProRes, GIF
- **Quality Presets** - Draft, Good, High, Lossless
- **Custom Settings** - Bitrate, codec, resolution control
- **Aspect Ratios** - 16:9, 9:16, 4:3, 1:1, 21:9

---

## 🛠 Development

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)

### Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/apex-editor.git
cd apex-editor

# Install dependencies
pnpm install

# Run development server (web)
pnpm dev

# Run Electron development
pnpm electron:dev
```

### Build

```bash
# Build web version
pnpm build

# Build desktop application (all platforms)
pnpm electron:build

# Platform-specific builds
pnpm electron:build:win    # Windows
pnpm electron:build:mac    # macOS
pnpm electron:build:linux  # Linux
```

---

## 🔧 Tech Stack

| Category | Technologies |
|----------|-------------|
| **Framework** | Next.js 15, React 19 |
| **Desktop** | Electron |
| **Video Engine** | Remotion |
| **State** | Zustand |
| **Styling** | Tailwind CSS |
| **UI** | Radix UI, Framer Motion |
| **AI** | ElevenLabs, Web Speech API |

---

## 📁 Project Structure

```
apex-editor/
├── electron/              # Electron main process
├── public/                # Static assets
├── src/
│   ├── app/               # Next.js app router
│   │   └── api/           # API routes (voice, transcription)
│   ├── components/        # Reusable UI components
│   ├── features/
│   │   └── editor/        # Video editor
│   │       ├── control-item/   # Property panels
│   │       ├── menu-item/      # Left sidebar panels
│   │       ├── multicam/       # Multi-cam editing
│   │       ├── store/          # State management
│   │       └── hooks/          # Custom hooks
│   └── lib/
│       └── services/      # AI/TTS/Transcription services
└── build/                 # Build resources (icons)
```

---

## ⌨️ Keyboard Shortcuts

| Category | Shortcut | Action |
|----------|----------|--------|
| **Tools** | V | Selection |
| | C | Razor/Cut |
| | H | Hand/Pan |
| | Z | Zoom |
| | B | Ripple Edit |
| **Playback** | Space | Play/Pause |
| | J/K/L | Shuttle controls |
| | ← / → | Step frame |
| **Editing** | Ctrl+S | Split at playhead |
| | Ctrl+D | Duplicate |
| | Delete | Delete selected |
| **Multi-Cam** | 1-9 | Switch camera angle |

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

<p align="center">
  Made with ❤️ by the Apex Editor Team
</p>
