<p align="center">
  <img src="public/logo/logo.png" alt="Apex Editor Logo" width="120" height="120">
</p>

<h1 align="center">Apex Editor</h1>

<p align="center">
  A modern video editor available as both a desktop application and web-based editor.
  <br>
  Create, edit, and export professional videos with ease.
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#development">Development</a> •
  <a href="#tech-stack">Tech Stack</a>
</p>

---

## Features

- **Timeline Editor** - Multi-track timeline with drag-and-drop support
- **Real-time Preview** - Instant playback of your edits
- **Text & Captions** - Add animated text overlays and auto-generated captions
- **Media Library** - Import images, videos, and audio files
- **Transitions & Animations** - Apply smooth transitions and text animations
- **Audio Editing** - Volume control, audio visualization, and silence removal
- **Auto-Cut** - Automatically detect and remove silent portions
- **Multiple Aspect Ratios** - Support for 16:9 (YouTube), 9:16 (TikTok/Shorts), 1:1 (Instagram)
- **Project Management** - Save and load projects locally or to browser storage
- **Export Options** - Multiple formats (MP4, WebM, GIF) and quality settings

## Installation

### Desktop Application

Download the latest installer for your platform:

- **Windows**: `Apex-Editor-Setup-x.x.x.exe`
- **macOS**: `Apex-Editor-x.x.x.dmg`
- **Linux**: `Apex-Editor-x.x.x.AppImage`

### Web Version

Visit the hosted web version at your deployment URL.

## Development

### Prerequisites

- Node.js 18+
- pnpm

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

# Build desktop application
pnpm electron:build
```

## Tech Stack

- **Framework**: Next.js 15, React 19
- **Desktop**: Electron
- **Video Engine**: Remotion
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Animations**: Framer Motion

## Project Structure

```
apex-editor/
├── electron/          # Electron main process
├── public/            # Static assets
├── src/
│   ├── app/           # Next.js app router
│   ├── components/    # Reusable UI components
│   ├── features/      # Feature-specific code
│   │   └── editor/    # Video editor components
│   └── hooks/         # Custom React hooks
└── build/             # Build resources (icons)
```

## License

MIT License - see LICENSE file for details.
