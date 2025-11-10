# Roteiro - Screenplay Writing Tool

## Overview
This is a React + TypeScript + Vite application for writing screenplays and scripts in Portuguese. The application provides a user-friendly interface for creating scenes, adding dialogue, and organizing script content. It includes features like voice recognition for transcription, scene management, and script export capabilities.

## Project Structure
- **Frontend Framework**: React 19 with TypeScript
- **Build Tool**: Vite 7
- **Language**: TypeScript
- **Styling**: CSS (App.css, index.css)
- **Main Components**:
  - `App.tsx`: Main application component with screenplay editor
  - `main.tsx`: Application entry point
  - Scene and dialogue management components

## Key Features
- Scene creation and management with drag-and-drop ordering
- Dialogue input with character names
- **Scene notes functionality** - Add annotation boxes within scenes
- Character management system with code mapping
- Voice recognition support for transcription (Portuguese - pt-BR)
- Notes and ideas sections
- Script export functionality
- Counter for tracking scenes/dialogues
- Local storage persistence
- Spanish translation capability with character code integration
- **Consolidated notes view** - "Anotações" tab in Final Script section displays all scene notes

## Development Setup
The project is configured to run in the Replit environment:
- **Dev Server**: Vite dev server on port 5000 (0.0.0.0)
- **HMR**: WebSocket configured for Replit's proxy environment
- **Workflow**: "Frontend" workflow running `npm run dev`
- **Allowed Hosts**: Configured to accept all hosts for Replit proxy compatibility

## Environment Configuration
- Host: 0.0.0.0 (to allow Replit proxy access)
- Port: 5000
- HMR WebSocket: Configured with wss:// protocol for Replit domain

## Dependencies
- React 19.1.1
- React DOM 19.1.1
- Vite 7.1.7
- TypeScript 5.8.3
- ESLint with React plugins

## Recent Changes

### November 10, 2025 - Translation Persistence & Progress Modal (Latest)
- ✅ **Spanish translations persistence** - Translations in the "Espanhol" section are now automatically saved to localStorage
- ✅ **Auto-restore translations** - When you reload the site, your Spanish translations are automatically restored
- ✅ **Organized state saved** - The "organized" state (isOrganized) is now preserved across sessions
- ✅ **Original translation backup** - The original translation text is saved for reference
- ✅ **Complete audio dialogues persistence** - All audio dialogue data persists and loads automatically (already implemented)
- ✅ **No data loss on reload** - You no longer need to click "Traduzir" again after reloading the page
- ✅ **Translation progress modal** - When translating to Spanish, a modal window shows the translation progress
- ✅ **Real-time progress tracking** - Shows current line being translated (e.g., "Traduzindo fala 5 de 20...")
- ✅ **Progress bar** - Visual progress bar that fills as translation progresses
- ✅ **Line preview** - Displays a preview of the current line being translated
- ✅ **Completion message** - Shows "Tradução concluída!" when finished
- ✅ **Error handling** - Displays error messages if translation fails

### November 7, 2025 - Script File Management & Notes Integration
- ✅ **Current screenplay download** - "Baixar" button downloads the current screenplay with dated filename (roteiro-YYYY-MM-DD.json)
- ✅ **File upload capability** - "Carregar" button allows importing screenplay JSON files from computer
- ✅ **Drag-and-drop upload** - Files can be dragged and dropped directly onto the "Carregar" button with visual feedback
- ✅ **Streamlined UI** - Simplified button labels ("Baixar" and "Carregar") for cleaner interface
- ✅ **Silent upload success** - No popup notification on successful load (only error alerts shown)
- ✅ **Reorganized UI** - "Limpar Roteiro" button moved to bottom of "Salvar/Carregar Roteiro" section
- ✅ **Notes in Final Script** - Annotations now appear in "Roteiro Final" tab formatted as [anotação]
- ✅ **Round-trip note editing** - Notes can be edited directly in "Roteiro Final" textarea and are preserved when re-parsed
- ✅ **Robust file parsing** - Upload function handles malformed files gracefully, auto-migrates missing dialogues/notes arrays
- ✅ **Input reset** - File input clears after upload to allow re-uploading same file

### November 7, 2025 - Audio Dialogues Persistence & Bidirectional Sync
- ✅ **Bidirectional synchronization** - Edits made in "Geração de Áudio" are now automatically synced back to "Espanhol" translation view
- ✅ **Real-time translation updates** - When you edit a dialogue in the audio generation page, the Spanish translation section updates immediately
- ✅ **Audio dialogues persistence** - audioDialogues now saved to localStorage automatically
- ✅ **Preserved manual edits** - When clicking "Gerar", manual edits to translations are preserved instead of being overwritten
- ✅ **Smart merge logic** - prepareAudioDialogues now merges with existing data instead of replacing everything
- ✅ **Clear on translate** - Only when clicking "Traduzir" are the audioDialogues reset, ensuring fresh start with new translations
- ✅ **UI button updates** - "Configurar Personagens" → "Personagens", "Configurar Palavras" → "Palavras"
- ✅ **Conditional button display** - "Palavras" button only shows on main script page, not on other screens
- ✅ **Keywords modal cleanup** - Removed explanatory text from keywords configuration modal
- ✅ **Fixed notes section margins** - Corrected left panel margins for consistent layout across all sections (Anotações, Ideias de Vídeos, etc.)

### November 7, 2025 - Enhanced Keyword Autocomplete System
- ✅ **"Configurar Palavras" button** - New button in Information panel to configure keyword autocomplete
- ✅ **Keywords modal** - Modal interface to add/edit keyword list (one per line)
- ✅ **Improved autocomplete behavior** - Extracts full word around cursor and maintains suggestions visible while typing (not just at 2 letters)
- ✅ **Smart word replacement** - Replaces entire word when selecting suggestion, not just last 2 characters
- ✅ **Keyboard navigation** - Navigate suggestions with ↑/↓ arrows, select with Enter, close with Escape
- ✅ **Visual feedback** - Selected suggestion is highlighted, wrap-around navigation at list boundaries
- ✅ **Minimalista design** - Compact dropdown (220px max-width, 0.85em font, reduced padding, 5px scrollbar)
- ✅ **Click-to-complete** - Click on suggested word to auto-insert into scene content
- ✅ **Keywords persistence** - Keywords saved to localStorage (`roteiro_keywords`)
- ✅ **Character ID copy enhancement** - Can now copy character code by clicking name in translation view **always**, not just in "Organizar" mode

### November 10, 2025 - Scene Duration Feature & Script Formatting
- ✅ **Scene duration button** - Added duration button (5/10) next to "Nota" button in each scene header
- ✅ **Toggle duration** - Click the duration button to toggle between 5 and 10 seconds
- ✅ **Duration persistence** - Scene durations are saved to localStorage and persist across sessions
- ✅ **"Duração" tab** - New tab in "Roteiro Final" between "Cenas" and "Falas"
- ✅ **Duration list view** - Displays all scene durations in a simple list format (one number per line)
- ✅ **Copy durations** - "Copiar" button in "Duração" tab to copy all durations to clipboard
- ✅ **Improved copy formatting** - Removed extra spacing between lines when copying from "Cenas" and "Duração" tabs (now uses single line breaks instead of double)
- ✅ **Data migration** - Automatic migration adds duration: 5 to existing scenes in localStorage
- ✅ **Default duration** - All new scenes default to 5 seconds duration

### November 10, 2025 - Fresh GitHub Import Setup
- ✅ Fresh GitHub import completed and configured for Replit
- ✅ Installed npm dependencies (202 packages)
- ✅ Vite already pre-configured for Replit environment:
  - Host: 0.0.0.0 on port 5000
  - allowedHosts: ['*'] for Replit proxy compatibility
  - HMR WebSocket configured for proper hot reloading
- ✅ Created .gitignore for Node.js project
- ✅ Configured "dev" workflow running `npm run dev` on port 5000 with webview output
- ✅ Application successfully running and verified
- ✅ Deployment configured for autoscale:
  - Build: `npm run build`
  - Run: `npx vite preview --host 0.0.0.0 --port 5000`
- ✅ TypeScript using 'bundler' module resolution for Vite compatibility
- ✅ Verified application loads correctly with all features functional
- ✅ Dark themed screenplay editor interface working properly

### Scene Notes Feature (November 7, 2025):
- ✅ **"Nota" button** - Added next to "Fala" button in scene header for creating annotation boxes
- ✅ **NoteBox component** - Displays notes within scenes with edit/delete functionality
- ✅ **"Anotações" tab** - New tab in "Roteiro Final" section showing consolidated list of all scene notes
- ✅ **Data migration** - Backward compatibility for legacy localStorage and saved scripts (auto-adds notes: [] to old scenes)
- ✅ **Defensive rendering** - Using optional chaining (scene.notes?.map) to prevent crashes with malformed data

### New Audio Generation Features:
- ✅ Portuguese version display in Audio Generation section (gray italic text next to character name)
- ✅ Cancel button during audio generation with partial download support (using useRef for proper state management)
- ✅ Floating translator widget with Google favicon (opens inside page, bottom-right, 400px width)
- ✅ Real-time translation ES→PT using MyMemory API (free, no API key required)
- ✅ Auto-translate with 800ms debounce for smooth UX
- ✅ Minimalist translator design matching app dark theme
- ✅ Audio generation stores and displays original Portuguese lines alongside translations
- ✅ **Smaller translator icon** (20px instead of 24px)
- ✅ **Bidirectional translation toggle** - Click "ES → PT" to swap to "PT → ES" with localStorage persistence
- ✅ **Simplified audio filenames** - Changed from `cena_1_Character.mp3` to `1_Character.mp3`
- ✅ **Drag-and-drop character reordering** - Characters can be reordered by dragging the handle (≡) with smooth animations, visual drop indicators, and polished transitions

### Technical Improvements:
- Fixed cancel generation bug by using `useRef` instead of `useState` for async loop state management
- Implemented in-page translator widget with MyMemory Translation API
- Added debounced translation (800ms) for better performance
- Optimized translator button design for minimalist aesthetic
- Added bidirectional translation support with state persistence
- Translator automatically swaps input/output fields when direction is toggled
- Audio filename generation simplified for better file organization
- Implemented HTML5 Drag and Drop API for character list reordering with enhanced animations
- Drag handle (≡) provides visual feedback with hover states (scale effect) and cursor changes (grab/grabbing)
- Smooth cubic-bezier transitions (0.3s) for all drag interactions
- Visual feedback during drag: slight rotation, scale reduction, elevated shadow, and reduced opacity
- Blue line indicator shows drop zone target during drag-over
- Hover effect on items: subtle right translation and border highlight
- Character order persists automatically via localStorage

## Deployment
- **Type**: Autoscale (stateless web application)
- **Build**: `npm run build` (compiles TypeScript and builds production bundle)
- **Run**: `npx vite preview --host 0.0.0.0 --port 5000` (serves production build)

## Local Storage
The application uses localStorage to persist:
- Scenes and dialogues
- Notes
- Ideas
- Counter state
- Saved scripts
- Voice button preferences
- Keywords (autocomplete suggestions)
- Characters and their codes
- Translator direction preference
- ElevenLabs API key
- Audio dialogues (with manual edits preserved)
- **Spanish translations** (translatedDialogues) - NEW
- **Translation organized state** (isOrganized) - NEW
- **Original translation backup** (originalTranslation) - NEW
