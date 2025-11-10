import React, { useState, useCallback, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import './App.css';

// --- Tipos ---
interface Dialogue {
  id: string;
  character: string;
  line: string;
}

interface Note {
  id: string;
  content: string;
}

interface Scene {
  id: string;
  content: string;
  dialogues: Dialogue[];
  notes: Note[];
  duration: 5 | 10;
  listening?: boolean;
  activeDialogueId?: string;
  activeCharacterDialogueId?: string;
}

interface Character {
  id: string;
  name: string;
  code: string;
}

interface AudioDialogue {
  id: string;
  sceneNumber: number;
  character: string;
  line: string;
  originalLine: string;
  voiceId: string;
}

// Gera IDs únicos
const generateId = () => Date.now().toString() + Math.random().toString(36).substring(2, 9);

// --- Componente da Fala ---
interface DialogueBoxProps {
  dialogue: Dialogue;
  sceneId: string;
  onDialogueChange: (sceneId: string, dialogueId: string, field: 'character' | 'line', value: string) => void;
  onDeleteDialogue: (sceneId: string, dialogueId: string) => void;
  onStartDialogueRec: (sceneId: string, dialogueId: string) => void;
  onStopDialogueRec: (sceneId: string, dialogueId: string) => void;
  onStartCharacterRec: (sceneId: string, dialogueId: string) => void;
  onStopCharacterRec: (sceneId: string, dialogueId: string) => void;
  isListening: boolean;
  isCharacterListening: boolean;
  voiceButtonsEnabled: boolean;
  characters: Character[];
}

const DialogueBox: React.FC<DialogueBoxProps> = ({ dialogue, sceneId, onDialogueChange, onDeleteDialogue, onStartDialogueRec, onStopDialogueRec, onStartCharacterRec, onStopCharacterRec, isListening, isCharacterListening, voiceButtonsEnabled, characters }) => {
  const [showCharacterSelect, setShowCharacterSelect] = useState(false);

  return (
    <div className="dialogue-box">
      <div className="dialogue-inputs-compact">
        <div className="dialogue-character-container">
          <input
            type="text"
            className="dialogue-character-input"
            value={dialogue.character}
            onChange={(e) => onDialogueChange(sceneId, dialogue.id, 'character', e.target.value)}
          />
          <button
            className="character-select-button"
            onClick={() => setShowCharacterSelect(!showCharacterSelect)}
            title="Selecionar personagem"
          >
            ▾
          </button>
          {showCharacterSelect && characters.length > 0 && (
            <div className="character-dropdown">
              {characters.map((char) => (
                <div
                  key={char.id}
                  className="character-option"
                  onClick={() => {
                    onDialogueChange(sceneId, dialogue.id, 'character', char.name);
                    setShowCharacterSelect(false);
                  }}
                >
                  {char.name}
                </div>
              ))}
            </div>
          )}
          {voiceButtonsEnabled && (isCharacterListening ? (
            <button
              className="dialogue-voice-button recording"
              onClick={() => onStopCharacterRec(sceneId, dialogue.id)}
              title="Parar gravação"
            >
              ⏹
            </button>
          ) : (
            <button
              className="dialogue-voice-button"
              onClick={() => onStartCharacterRec(sceneId, dialogue.id)}
              title="Gravar nome"
            >
              🔴
            </button>
          ))}
        </div>
        <div className="dialogue-line-container">
          <textarea
            className="dialogue-line-input-compact"
            value={dialogue.line}
            onChange={(e) => onDialogueChange(sceneId, dialogue.id, 'line', e.target.value)}
          />
          {voiceButtonsEnabled && (isListening ? (
            <button
              className="dialogue-voice-button recording"
              onClick={() => onStopDialogueRec(sceneId, dialogue.id)}
              title="Parar gravação"
            >
              ⏹
            </button>
          ) : (
            <button
              className="dialogue-voice-button"
              onClick={() => onStartDialogueRec(sceneId, dialogue.id)}
              title="Gravar fala"
            >
              🔴
            </button>
          ))}
        </div>
      </div>
      <button
        className="delete-dialogue-button"
        onClick={() => onDeleteDialogue(sceneId, dialogue.id)}
        title="Deletar Fala"
      >
        ×
      </button>
    </div>
  );
};

// --- Componente da Nota ---
interface NoteBoxProps {
  note: Note;
  sceneId: string;
  onNoteChange: (sceneId: string, noteId: string, value: string) => void;
  onDeleteNote: (sceneId: string, noteId: string) => void;
}

const NoteBox: React.FC<NoteBoxProps> = ({ note, sceneId, onNoteChange, onDeleteNote }) => {
  return (
    <div className="note-box">
      <textarea
        className="note-input"
        placeholder="Escreva sua anotação aqui..."
        value={note.content}
        onChange={(e) => onNoteChange(sceneId, note.id, e.target.value)}
      />
      <button
        className="delete-note-button"
        onClick={() => onDeleteNote(sceneId, note.id)}
        title="Deletar Nota"
      >
        ×
      </button>
    </div>
  );
};

// --- Componente da Cena ---
interface SceneBoxProps {
  scene: Scene;
  index: number;
  totalScenes: number;
  onContentChange: (id: string, newContent: string) => void;
  onDelete: (id: string) => void;
  onAddDialogue: (sceneId: string) => void;
  onDialogueChange: (sceneId: string, dialogueId: string, field: 'character' | 'line', value: string) => void;
  onDeleteDialogue: (sceneId: string, dialogueId: string) => void;
  onAddNote: (sceneId: string) => void;
  onNoteChange: (sceneId: string, noteId: string, value: string) => void;
  onDeleteNote: (sceneId: string, noteId: string) => void;
  onToggleDuration: (sceneId: string) => void;
  onStartRec: (sceneId: string) => void;
  onStopRec: (sceneId: string) => void;
  onStartDialogueRec: (sceneId: string, dialogueId: string) => void;
  onStopDialogueRec: (sceneId: string, dialogueId: string) => void;
  onStartCharacterRec: (sceneId: string, dialogueId: string) => void;
  onStopCharacterRec: (sceneId: string, dialogueId: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onAddSceneAbove: (index: number) => void;
  onAddSceneBelow: (index: number) => void;
  voiceButtonsEnabled: boolean;
  characters: Character[];
  onSceneContentChange?: (sceneId: string, newContent: string, cursorPosition: number) => void;
  autocompleteData?: { sceneId: string; suggestions: string[] } | null;
  onSelectSuggestion?: (sceneId: string, suggestion: string, textarea: HTMLTextAreaElement) => void;
  autocompleteSelectedIndex?: number;
  onAutocompleteNavigate?: (direction: 'up' | 'down' | 'close') => void;
  onAutocompleteSelect?: () => void;
}

const SceneBox: React.FC<SceneBoxProps> = ({
  scene,
  index,
  totalScenes,
  onContentChange,
  onDelete,
  onAddDialogue,
  onDialogueChange,
  onDeleteDialogue,
  onAddNote,
  onNoteChange,
  onDeleteNote,
  onToggleDuration,
  onStartRec,
  onStopRec,
  onStartDialogueRec,
  onStopDialogueRec,
  onStartCharacterRec,
  onStopCharacterRec,
  onMoveUp,
  onMoveDown,
  onAddSceneAbove,
  onAddSceneBelow,
  voiceButtonsEnabled,
  characters,
  onSceneContentChange,
  autocompleteData,
  onSelectSuggestion,
  autocompleteSelectedIndex = 0,
  onAutocompleteNavigate,
  onAutocompleteSelect,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const showAutocomplete = autocompleteData && autocompleteData.sceneId === scene.id && autocompleteData.suggestions.length > 0;
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showAutocomplete) return;
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      onAutocompleteNavigate?.('down');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onAutocompleteNavigate?.('up');
    } else if (e.key === 'Enter' && autocompleteData.suggestions.length > 0) {
      e.preventDefault();
      onAutocompleteSelect?.();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onAutocompleteNavigate?.('close' as any); // Fecha o autocomplete
    }
  };

  return (
    <div className="scene-wrapper">
      <div className="scene-box" data-scene-id={scene.id}>
        <div className="scene-content">
        <header className="scene-header">
          <span className="scene-index">{index + 1}</span>
          <div className="scene-actions">
            {voiceButtonsEnabled && (scene.listening ? (
              <button
                className="voice-button recording"
                onClick={() => onStopRec(scene.id)}
                title="Parar gravação"
              >
                ⏹
              </button>
            ) : (
              <button
                className="voice-button"
                onClick={() => onStartRec(scene.id)}
                title="Gravar cena"
              >
                🔴
              </button>
            ))}

            <button
              className="add-dialogue-button"
              onClick={() => onAddDialogue(scene.id)}
              title="Adicionar Fala"
            >
              Fala
            </button>
            <button
              className="add-note-button"
              onClick={() => onAddNote(scene.id)}
              title="Adicionar Nota"
            >
              Nota
            </button>
            <button
              className="add-note-button"
              onClick={() => onToggleDuration(scene.id)}
              title="Duração da cena"
            >
              {scene.duration}
            </button>
            <button
              className="delete-button"
              onClick={() => onDelete(scene.id)}
              title="Deletar Cena"
            >
              ×
            </button>
          </div>
        </header>

        <div style={{ position: 'relative' }}>
          <textarea
            ref={textareaRef}
            className="scene-textarea scene-action-input"
            value={scene.content}
            onChange={(e) => {
              if (onSceneContentChange) {
                onSceneContentChange(scene.id, e.target.value, e.target.selectionStart);
              } else {
                onContentChange(scene.id, e.target.value);
              }
            }}
            onKeyDown={handleKeyDown}
          />
          {showAutocomplete && (
            <div className="autocomplete-suggestions">
              {autocompleteData.suggestions.map((suggestion, idx) => (
                <div
                  key={idx}
                  className={`autocomplete-item ${idx === autocompleteSelectedIndex ? 'selected' : ''}`}
                  onClick={() => {
                    if (onSelectSuggestion && textareaRef.current) {
                      onSelectSuggestion(scene.id, suggestion, textareaRef.current);
                    }
                  }}
                >
                  {suggestion}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dialogue-list">
          {scene.dialogues.map((dialogue) => (
            <DialogueBox
              key={dialogue.id}
              dialogue={dialogue}
              sceneId={scene.id}
              onDialogueChange={onDialogueChange}
              onDeleteDialogue={onDeleteDialogue}
              onStartDialogueRec={onStartDialogueRec}
              onStopDialogueRec={onStopDialogueRec}
              onStartCharacterRec={onStartCharacterRec}
              onStopCharacterRec={onStopCharacterRec}
              isListening={scene.activeDialogueId === dialogue.id}
              isCharacterListening={scene.activeCharacterDialogueId === dialogue.id}
              voiceButtonsEnabled={voiceButtonsEnabled}
              characters={characters}
            />
          ))}
        </div>

        <div className="note-list">
          {scene.notes?.map((note) => (
            <NoteBox
              key={note.id}
              note={note}
              sceneId={scene.id}
              onNoteChange={onNoteChange}
              onDeleteNote={onDeleteNote}
            />
          ))}
        </div>
        </div>
      </div>
      <div className="scene-controls">
        <button
          className="scene-control-btn"
          onClick={() => onMoveUp(index)}
          disabled={index === 0}
          title="Mover cena para cima"
        >
          ↑
        </button>
        <button
          className="scene-control-btn"
          onClick={() => onMoveDown(index)}
          disabled={index === totalScenes - 1}
          title="Mover cena para baixo"
        >
          ↓
        </button>
        <button
          className="scene-control-btn add-scene-ctrl"
          onClick={() => onAddSceneAbove(index)}
          title="Adicionar cena acima"
        >
          +↑
        </button>
        <button
          className="scene-control-btn add-scene-ctrl"
          onClick={() => onAddSceneBelow(index)}
          title="Adicionar cena abaixo"
        >
          +↓
        </button>
      </div>
    </div>
  );
};

// --- Componente Principal ---
const App: React.FC = () => {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [counter, setCounter] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'full' | 'scenes' | 'duration' | 'dialogues' | 'notes'>('full');
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState<boolean>(false);
  const [scriptPanelCollapsed, setScriptPanelCollapsed] = useState<boolean>(false);
  const [translatedDialogues, setTranslatedDialogues] = useState<string>('');
  const [isOrganized, setIsOrganized] = useState<boolean>(false);
  const [originalTranslation, setOriginalTranslation] = useState<string>('');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [ideas, setIdeas] = useState<string[]>([]);
  const [newIdea, setNewIdea] = useState<string>('');
  const [savedScripts, setSavedScripts] = useState<Array<{name: string, data: any}>>([]);
  const [newScriptName, setNewScriptName] = useState<string>('');
  const [voiceButtonsEnabled, setVoiceButtonsEnabled] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<'script' | 'characters' | 'audio'>('script');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [editingCharacterId, setEditingCharacterId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importText, setImportText] = useState<string>('');
  const [elevenLabsApiKey, setElevenLabsApiKey] = useState<string>('');
  const [audioDialogues, setAudioDialogues] = useState<AudioDialogue[]>([]);
  const [selectedAudioIds, setSelectedAudioIds] = useState<Set<string>>(new Set());
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<boolean>(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showSearchBox, setShowSearchBox] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<number[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState<number>(-1);
  const [showGenerationModal, setShowGenerationModal] = useState<boolean>(false);
  const [generationStatus, setGenerationStatus] = useState<{ current: number; total: number; message: string }>({ current: 0, total: 0, message: '' });
  const cancelGenerationRef = useRef<boolean>(false);
  const [showTranslationModal, setShowTranslationModal] = useState<boolean>(false);
  const [translationStatus, setTranslationStatus] = useState<{ current: number; total: number; message: string }>({ current: 0, total: 0, message: '' });
  const [showTranslator, setShowTranslator] = useState<boolean>(false);
  const [translatorInput, setTranslatorInput] = useState<string>('');
  const [translatorOutput, setTranslatorOutput] = useState<string>('');
  const [translatorDirection, setTranslatorDirection] = useState<'es-pt' | 'pt-es'>('es-pt');
  const translatorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [showKeywordsModal, setShowKeywordsModal] = useState<boolean>(false);
  const [keywordsText, setKeywordsText] = useState<string>('');
  const [autocompleteWord, setAutocompleteWord] = useState<string>('');
  const [autocompletePosition, setAutocompletePosition] = useState<{ sceneId: string; suggestions: string[] } | null>(null);
  const [autocompleteSelectedIndex, setAutocompleteSelectedIndex] = useState<number>(0);
  const scriptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const activeSceneRef = useRef<string | null>(null);
  const dialogueRecognitionRef = useRef<SpeechRecognition | null>(null);
  const activeDialogueRef = useRef<{ sceneId: string; dialogueId: string } | null>(null);
  const characterRecognitionRef = useRef<SpeechRecognition | null>(null);
  const activeCharacterRef = useRef<{ sceneId: string; dialogueId: string } | null>(null);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef<boolean>(false);

  // 🔹 Carrega dados do localStorage ao iniciar
  useEffect(() => {
    const saved = localStorage.getItem('roteiro_scenes');
    if (saved) {
      try {
        const loadedScenes = JSON.parse(saved);
        // Migração: garante que todas as cenas têm a propriedade notes e duration
        const migratedScenes = loadedScenes.map((scene: any) => ({
          ...scene,
          notes: scene.notes ?? [],
          duration: scene.duration ?? 5
        }));
        setScenes(migratedScenes);
      } catch {
        console.warn('Erro ao carregar cenas salvas');
      }
    }
    const savedNotes = localStorage.getItem('roteiro_notes');
    if (savedNotes) {
      setNotes(savedNotes);
    }
    const savedCounter = localStorage.getItem('roteiro_counter');
    if (savedCounter) {
      setCounter(parseInt(savedCounter, 10));
    }
    const savedIdeas = localStorage.getItem('roteiro_ideas');
    if (savedIdeas) {
      try {
        setIdeas(JSON.parse(savedIdeas));
      } catch {
        console.warn('Erro ao carregar ideias salvas');
      }
    }
    const savedScriptsList = localStorage.getItem('roteiro_saved_scripts');
    if (savedScriptsList) {
      try {
        setSavedScripts(JSON.parse(savedScriptsList));
      } catch {
        console.warn('Erro ao carregar roteiros salvos');
      }
    }
    const savedVoiceButtons = localStorage.getItem('roteiro_voice_buttons_enabled');
    if (savedVoiceButtons !== null) {
      setVoiceButtonsEnabled(savedVoiceButtons === 'true');
    }
    const savedCharacters = localStorage.getItem('roteiro_characters');
    if (savedCharacters) {
      try {
        setCharacters(JSON.parse(savedCharacters));
      } catch {
        console.warn('Erro ao carregar personagens salvos');
      }
    }
  }, []);

  // 🔹 Salva cenas sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_scenes', JSON.stringify(scenes));
  }, [scenes]);

  // 🔹 Salva anotações sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_notes', notes);
  }, [notes]);

  // 🔹 Salva contador sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_counter', counter.toString());
  }, [counter]);

  // 🔹 Salva ideias sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_ideas', JSON.stringify(ideas));
  }, [ideas]);

  // 🔹 Salva estado dos botões de voz sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_voice_buttons_enabled', voiceButtonsEnabled.toString());
  }, [voiceButtonsEnabled]);

  // 🔹 Salva personagens sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_characters', JSON.stringify(characters));
  }, [characters]);

  // 🔹 Carrega direção do tradutor ao iniciar
  useEffect(() => {
    const savedDirection = localStorage.getItem('roteiro_translator_direction');
    if (savedDirection === 'es-pt' || savedDirection === 'pt-es') {
      setTranslatorDirection(savedDirection);
    }
  }, []);

  // 🔹 Salva direção do tradutor sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_translator_direction', translatorDirection);
  }, [translatorDirection]);

  // 🔹 Carrega API key do ElevenLabs ao iniciar
  useEffect(() => {
    const savedApiKey = localStorage.getItem('roteiro_elevenlabs_api_key');
    if (savedApiKey) {
      setElevenLabsApiKey(savedApiKey);
    }
  }, []);

  // 🔹 Salva API key do ElevenLabs sempre que mudar
  useEffect(() => {
    if (elevenLabsApiKey) {
      localStorage.setItem('roteiro_elevenlabs_api_key', elevenLabsApiKey);
    }
  }, [elevenLabsApiKey]);

  // 🔹 Carrega palavras-chave ao iniciar
  useEffect(() => {
    const savedKeywords = localStorage.getItem('roteiro_keywords');
    if (savedKeywords) {
      try {
        setKeywords(JSON.parse(savedKeywords));
      } catch {
        console.warn('Erro ao carregar palavras-chave salvas');
      }
    }
  }, []);

  // 🔹 Salva palavras-chave sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_keywords', JSON.stringify(keywords));
  }, [keywords]);

  // 🔹 Carrega audioDialogues ao iniciar
  useEffect(() => {
    const savedAudioDialogues = localStorage.getItem('roteiro_audio_dialogues');
    if (savedAudioDialogues) {
      try {
        setAudioDialogues(JSON.parse(savedAudioDialogues));
      } catch {
        console.warn('Erro ao carregar diálogos de áudio salvos');
      }
    }
  }, []);

  // 🔹 Salva audioDialogues sempre que mudar
  useEffect(() => {
    if (audioDialogues.length > 0) {
      localStorage.setItem('roteiro_audio_dialogues', JSON.stringify(audioDialogues));
    }
  }, [audioDialogues]);

  // 🔹 Carrega traduções em espanhol ao iniciar
  useEffect(() => {
    const savedTranslation = localStorage.getItem('roteiro_translated_dialogues');
    if (savedTranslation) {
      setTranslatedDialogues(savedTranslation);
    }
    const savedIsOrganized = localStorage.getItem('roteiro_is_organized');
    if (savedIsOrganized !== null) {
      setIsOrganized(savedIsOrganized === 'true');
    }
    const savedOriginalTranslation = localStorage.getItem('roteiro_original_translation');
    if (savedOriginalTranslation) {
      setOriginalTranslation(savedOriginalTranslation);
    }
  }, []);

  // 🔹 Salva traduções em espanhol sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_translated_dialogues', translatedDialogues);
  }, [translatedDialogues]);

  // 🔹 Salva estado de organização sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_is_organized', isOrganized.toString());
  }, [isOrganized]);

  // 🔹 Salva tradução original sempre que mudar
  useEffect(() => {
    localStorage.setItem('roteiro_original_translation', originalTranslation);
  }, [originalTranslation]);

  // Adiciona cena
  const addScene = useCallback(() => {
    const newScene: Scene = { id: generateId(), content: '', dialogues: [], notes: [], duration: 5 };
    setScenes((prev) => [...prev, newScene]);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 0);
  }, []);

  const deleteScene = useCallback((id: string) => {
    if (activeSceneRef.current === id) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      activeSceneRef.current = null;
    }
    setScenes((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleContentChange = useCallback((id: string, newContent: string) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, content: newContent } : s)));
  }, []);

  const addDialogue = useCallback((sceneId: string) => {
    const newDialogue: Dialogue = { id: generateId(), character: '', line: '' };
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId ? { ...s, dialogues: [...s.dialogues, newDialogue] } : s
      )
    );
  }, []);

  const deleteDialogue = useCallback((sceneId: string, dialogueId: string) => {
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId ? { ...s, dialogues: s.dialogues.filter((d) => d.id !== dialogueId) } : s
      )
    );
  }, []);

  const handleDialogueChange = useCallback(
    (sceneId: string, dialogueId: string, field: 'character' | 'line', value: string) => {
      setScenes((prev) =>
        prev.map((s) => {
          if (s.id !== sceneId) return s;
          return {
            ...s,
            dialogues: s.dialogues.map((d) => (d.id === dialogueId ? { ...d, [field]: value } : d)),
          };
        })
      );
    },
    []
  );

  const addNote = useCallback((sceneId: string) => {
    const newNote: Note = { id: generateId(), content: '' };
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId ? { ...s, notes: [...s.notes, newNote] } : s
      )
    );
  }, []);

  const deleteNote = useCallback((sceneId: string, noteId: string) => {
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId ? { ...s, notes: s.notes.filter((n) => n.id !== noteId) } : s
      )
    );
  }, []);

  const toggleDuration = useCallback((sceneId: string) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, duration: s.duration === 5 ? 10 : 5 } : s))
    );
  }, []);

  const handleNoteChange = useCallback((sceneId: string, noteId: string, value: string) => {
    setScenes((prev) =>
      prev.map((s) => {
        if (s.id !== sceneId) return s;
        return {
          ...s,
          notes: s.notes.map((n) => (n.id === noteId ? { ...n, content: value } : n)),
        };
      })
    );
  }, []);

  // Reconhecimento de voz
  const startRec = (sceneId: string) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert('Seu navegador não suporta SpeechRecognition');
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      activeSceneRef.current = null;
    }

    const rec: SpeechRecognition = new SR();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let finalAppend = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalAppend += res[0].transcript;
        }
      }
      if (finalAppend.trim()) {
        setScenes((prev) =>
          prev.map((s) =>
            s.id === sceneId
              ? { ...s, content: (s.content ? s.content + ' ' : '') + finalAppend.trim() }
              : s
          )
        );
      }
    };

    rec.onend = () => {
      setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, listening: false } : s)));
      recognitionRef.current = null;
      activeSceneRef.current = null;
    };

    rec.onerror = () => {
      recognitionRef.current = null;
      activeSceneRef.current = null;
      setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, listening: false } : s)));
    };

    try {
      rec.start();
      recognitionRef.current = rec;
      activeSceneRef.current = sceneId;
      setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, listening: true } : s)));
    } catch (err) {
      console.error('Erro ao iniciar reconhecimento:', err);
      alert('Não foi possível iniciar o reconhecimento. Tente novamente.');
    }
  };

  const stopRec = (sceneId: string) => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    activeSceneRef.current = null;
    setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, listening: false } : s)));
  };

  // Reconhecimento de voz para diálogos individuais
  const startDialogueRec = (sceneId: string, dialogueId: string) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert('Seu navegador não suporta SpeechRecognition');
      return;
    }

    if (dialogueRecognitionRef.current) {
      dialogueRecognitionRef.current.stop();
      dialogueRecognitionRef.current = null;
      activeDialogueRef.current = null;
    }

    const rec: SpeechRecognition = new SR();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let finalAppend = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalAppend += res[0].transcript;
        }
      }
      if (finalAppend.trim()) {
        setScenes((prev) =>
          prev.map((s) => {
            if (s.id !== sceneId) return s;
            return {
              ...s,
              dialogues: s.dialogues.map((d) => {
                if (d.id !== dialogueId) return d;
                return {
                  ...d,
                  line: (d.line ? d.line + ' ' : '') + finalAppend.trim(),
                };
              }),
            };
          })
        );
      }
    };

    rec.onend = () => {
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeDialogueId: undefined } : s))
      );
      dialogueRecognitionRef.current = null;
      activeDialogueRef.current = null;
    };

    rec.onerror = () => {
      dialogueRecognitionRef.current = null;
      activeDialogueRef.current = null;
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeDialogueId: undefined } : s))
      );
    };

    try {
      rec.start();
      dialogueRecognitionRef.current = rec;
      activeDialogueRef.current = { sceneId, dialogueId };
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeDialogueId: dialogueId } : s))
      );
    } catch (err) {
      console.error('Erro ao iniciar reconhecimento:', err);
      alert('Não foi possível iniciar o reconhecimento. Tente novamente.');
    }
  };

  const stopDialogueRec = (sceneId: string, dialogueId: string) => {
    dialogueRecognitionRef.current?.stop();
    dialogueRecognitionRef.current = null;
    activeDialogueRef.current = null;
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, activeDialogueId: undefined } : s))
    );
  };

  const startCharacterRec = (sceneId: string, dialogueId: string) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert('Seu navegador não suporta SpeechRecognition');
      return;
    }

    if (characterRecognitionRef.current) {
      characterRecognitionRef.current.stop();
      characterRecognitionRef.current = null;
      activeCharacterRef.current = null;
    }

    const rec: SpeechRecognition = new SR();
    rec.lang = 'pt-BR';
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalText += res[0].transcript;
        }
      }
      if (finalText.trim()) {
        setScenes((prev) =>
          prev.map((s) => {
            if (s.id !== sceneId) return s;
            return {
              ...s,
              dialogues: s.dialogues.map((d) => {
                if (d.id !== dialogueId) return d;
                return {
                  ...d,
                  character: finalText.trim(),
                };
              }),
            };
          })
        );
      }
    };

    rec.onend = () => {
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeCharacterDialogueId: undefined } : s))
      );
      characterRecognitionRef.current = null;
      activeCharacterRef.current = null;
    };

    rec.onerror = () => {
      characterRecognitionRef.current = null;
      activeCharacterRef.current = null;
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeCharacterDialogueId: undefined } : s))
      );
    };

    try {
      rec.start();
      characterRecognitionRef.current = rec;
      activeCharacterRef.current = { sceneId, dialogueId };
      setScenes((prev) =>
        prev.map((s) => (s.id === sceneId ? { ...s, activeCharacterDialogueId: dialogueId } : s))
      );
    } catch (err) {
      console.error('Erro ao iniciar reconhecimento:', err);
      alert('Não foi possível iniciar o reconhecimento. Tente novamente.');
    }
  };

  const stopCharacterRec = (sceneId: string, dialogueId: string) => {
    characterRecognitionRef.current?.stop();
    characterRecognitionRef.current = null;
    activeCharacterRef.current = null;
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, activeCharacterDialogueId: undefined } : s))
    );
  };

  // Exporta texto
  const formatScenesForExport = () => {
    return scenes
      .map((scene, index) => {
        let script = '';
        if (scene.content.trim()) script += `${index + 1} - ${scene.content.trim()}\n`;
        else script += `${index + 1}\n`;

        scene.dialogues.forEach((d) => {
          if (d.character.trim()) script += `${d.character.trim().toUpperCase()}\n`;
          if (d.line.trim()) script += `- ${d.line.trim()}\n`;
        });

        if (scene.notes && scene.notes.length > 0) {
          scene.notes.forEach((note) => {
            if (note.content.trim()) script += `[${note.content.trim()}]\n`;
          });
        }

        script += '\n';
        return script;
      })
      .join('');
  };

  const formatScenesOnly = () => {
    return scenes
      .map((scene, index) => {
        if (scene.content.trim()) return `${index + 1} - ${scene.content.trim()}`;
        return `${index + 1}`;
      })
      .join('\n');
  };

  const formatDurationsOnly = () => {
    return scenes
      .map((scene) => scene.duration.toString())
      .join('\n');
  };

  const formatDialoguesOnly = () => {
    return scenes
      .map((scene, index) => {
        let script = '';
        if (scene.dialogues.length > 0) {
          script += `${index + 1}\n`;
          scene.dialogues.forEach((d) => {
            if (d.character.trim()) script += `${d.character.trim().toUpperCase()}\n`;
            if (d.line.trim()) script += `- ${d.line.trim()}\n`;
          });
          script += '\n';
        }
        return script;
      })
      .filter(s => s.trim())
      .join('');
  };

  const translateToSpanish = async () => {
    setIsTranslating(true);
    try {
      const textToTranslate = formatDialoguesOnly();
      const lines = textToTranslate.split('\n');
      const translatedLines: string[] = [];

      // Conta quantas linhas precisam ser traduzidas
      const linesToTranslate = lines.filter(line => {
        const trimmedLine = line.trim();
        return trimmedLine.startsWith('-') && trimmedLine.replace('-', '').trim() !== '';
      });
      const totalLines = linesToTranslate.length;

      // Mostra o modal de progresso
      setShowTranslationModal(true);
      setTranslationStatus({ current: 0, total: totalLines, message: 'Iniciando tradução...' });

      let currentLine = 0;

      for (const line of lines) {
        const trimmedLine = line.trim();

        if (/^\d+$/.test(trimmedLine) || (trimmedLine === trimmedLine.toUpperCase() && trimmedLine !== '' && !trimmedLine.startsWith('-'))) {
          translatedLines.push(line);
        } else if (trimmedLine.startsWith('-')) {
          const textToTranslate = trimmedLine.replace('-', '').trim();

          if (textToTranslate) {
            currentLine++;
            setTranslationStatus({ 
              current: currentLine, 
              total: totalLines, 
              message: `Traduzindo fala ${currentLine} de ${totalLines}...\n"${textToTranslate.substring(0, 50)}${textToTranslate.length > 50 ? '...' : ''}"` 
            });

            try {
              const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(textToTranslate)}&langpair=pt|es`);
              const data = await response.json();

              if (data.responseData && data.responseData.translatedText) {
                translatedLines.push(`- ${data.responseData.translatedText}`);
              } else {
                translatedLines.push(line);
              }

              await new Promise(resolve => setTimeout(resolve, 200));
            } catch {
              translatedLines.push(line);
            }
          } else {
            translatedLines.push(line);
          }
        } else if (trimmedLine === '') {
          translatedLines.push('');
        } else {
          translatedLines.push(line);
        }
      }

      setTranslationStatus({ current: totalLines, total: totalLines, message: 'Tradução concluída!' });
      setTranslatedDialogues(translatedLines.join('\n'));
      // Limpa os audioDialogues quando traduzir novamente
      setAudioDialogues([]);
      localStorage.removeItem('roteiro_audio_dialogues');
    } catch (error) {
      console.error('Erro na tradução:', error);
      setTranslationStatus({ current: 0, total: 0, message: 'Erro ao traduzir. Tente novamente.' });
    } finally {
      setIsTranslating(false);
    }
  };

  // Atualiza cenas a partir do texto editado no roteiro final
  const handleFullScriptChange = (text: string) => {
    const lines = text.split('\n');
    const newScenes: Scene[] = [];
    let currentScene: Scene | null = null;

    lines.forEach((line) => {
      if (/^\d+/.test(line)) {
        if (currentScene) newScenes.push(currentScene);
        currentScene = { id: generateId(), content: '', dialogues: [], notes: [], duration: 5 };

        const match = line.match(/^\d+\s*-\s*(.*)$/);
        if (match) currentScene.content = match[1];
      } else if (line.trim().startsWith('[') && line.trim().endsWith(']')) {
        if (currentScene) {
          const noteContent = line.trim().slice(1, -1);
          currentScene.notes.push({ id: generateId(), content: noteContent });
        }
      } else if (line.trim().toUpperCase() === line.trim() && line.trim() !== '' && !line.startsWith('-')) {
        if (currentScene) {
          currentScene.dialogues.push({ id: generateId(), character: line.trim(), line: '' });
        }
      } else if (line.trim().startsWith('-')) {
        if (currentScene && currentScene.dialogues.length > 0) {
          currentScene.dialogues[currentScene.dialogues.length - 1].line = line.replace('-', '').trim();
        }
      }
    });

    if (currentScene) newScenes.push(currentScene);
    setScenes(newScenes);
  };

  const handleCounterMouseDown = () => {
    isHoldingRef.current = false;
    holdTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      setCounter(0);
    }, 1000);
  };

  const handleCounterClick = () => {
    if (!isHoldingRef.current) {
      setCounter(prev => prev + 1);
    }
    isHoldingRef.current = false;
  };

  const addIdea = () => {
    if (newIdea.trim()) {
      setIdeas(prev => [...prev, newIdea.trim()]);
      setNewIdea('');
    }
  };

  const deleteIdea = (index: number) => {
    setIdeas(prev => prev.filter((_, i) => i !== index));
  };

  const saveScript = () => {
    if (!newScriptName.trim()) {
      alert('Digite um nome para o roteiro');
      return;
    }

    const scriptData = {
      scenes,
      notes,
      counter,
      savedAt: new Date().toISOString()
    };

    const newSaved = {
      name: newScriptName.trim(),
      data: scriptData
    };

    const updated = [...savedScripts, newSaved];
    setSavedScripts(updated);
    localStorage.setItem('roteiro_saved_scripts', JSON.stringify(updated));
    setNewScriptName('');
  };

  const loadScript = (index: number) => {
    const script = savedScripts[index];
    if (!script) return;

    const { data } = script;
    if (data.scenes) {
      // Migração: garante que todas as cenas têm a propriedade notes e duration
      const migratedScenes = data.scenes.map((scene: any) => ({
        ...scene,
        notes: scene.notes ?? [],
        duration: scene.duration ?? 5
      }));
      setScenes(migratedScenes);
    }
    if (data.notes) setNotes(data.notes);
    if (data.counter !== undefined) setCounter(data.counter);
  };

  const deleteScript = (index: number) => {
    const updated = savedScripts.filter((_, i) => i !== index);
    setSavedScripts(updated);
    localStorage.setItem('roteiro_saved_scripts', JSON.stringify(updated));
  };

  const [showClearModal, setShowClearModal] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const clearScript = () => {
    setScenes([]);
    setNotes('');
    setCounter(0);
    setShowClearModal(false);
  };

  const downloadPreset = () => {
    const currentData = {
      scenes,
      notes,
      counter,
      savedAt: new Date().toISOString()
    };

    const dataStr = JSON.stringify(currentData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    
    const timestamp = new Date().toISOString().split('T')[0];
    const exportFileDefaultName = `roteiro-${timestamp}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        if (data.scenes) {
          const migratedScenes = data.scenes.map((scene: any) => ({
            ...scene,
            dialogues: scene.dialogues ?? [],
            notes: scene.notes ?? [],
            duration: scene.duration ?? 5
          }));
          setScenes(migratedScenes);
        }
        if (data.notes !== undefined) setNotes(data.notes);
        if (data.counter !== undefined) setCounter(data.counter);
        
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (error) {
        alert('Erro ao ler o arquivo. Certifique-se de que é um arquivo JSON válido.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processFile(file);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type === 'application/json' || file.name.endsWith('.json')) {
        processFile(file);
      } else {
        alert('Por favor, arraste um arquivo JSON.');
      }
    }
  };

  const handleCounterMouseUp = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const moveSceneUp = (index: number) => {
    if (index === 0) return;
    setScenes((prev) => {
      const newScenes = [...prev];
      [newScenes[index - 1], newScenes[index]] = [newScenes[index], newScenes[index - 1]];
      return newScenes;
    });
  };

  const moveSceneDown = (index: number) => {
    if (index === scenes.length - 1) return;
    setScenes((prev) => {
      const newScenes = [...prev];
      [newScenes[index], newScenes[index + 1]] = [newScenes[index + 1], newScenes[index]];
      return newScenes;
    });
  };

  const addSceneAbove = (index: number) => {
    const newScene: Scene = { id: generateId(), content: '', dialogues: [], notes: [], duration: 5 };
    setScenes((prev) => {
      const newScenes = [...prev];
      newScenes.splice(index, 0, newScene);
      return newScenes;
    });
  };

  const addSceneBelow = (index: number) => {
    const newScene: Scene = { id: generateId(), content: '', dialogues: [], notes: [], duration: 5 };
    setScenes((prev) => {
      const newScenes = [...prev];
      newScenes.splice(index + 1, 0, newScene);
      return newScenes;
    });
  };

  const organizeTranslatedDialogues = (translatedText: string) => {
    const lines = translatedText.split('\n');
    const dialogues: Array<{ character: string; line: string; sceneIndex: number }> = [];
    let currentCharacter = '';
    let currentSceneIndex = 0;

    lines.forEach((line) => {
      const trimmedLine = line.trim();

      if (/^\d+$/.test(trimmedLine)) {
        currentSceneIndex = parseInt(trimmedLine, 10);
      } else if (trimmedLine && trimmedLine === trimmedLine.toUpperCase() && !trimmedLine.startsWith('-')) {
        currentCharacter = trimmedLine;
      } else if (trimmedLine.startsWith('-')) {
        const cleanLine = trimmedLine.replace(/^-\s*/, '').replace(/^["']/, '').replace(/["']$/, '').trim();
        if (cleanLine) {
          dialogues.push({
            character: currentCharacter,
            line: cleanLine,
            sceneIndex: currentSceneIndex
          });
        }
      }
    });

    dialogues.sort((a, b) => {
      if (a.character === b.character) {
        return a.sceneIndex - b.sceneIndex;
      }
      return a.character.localeCompare(b.character);
    });

    let output = '';
    let lastCharacter = '';
    dialogues.forEach(({ character, line, sceneIndex }) => {
      if (character !== lastCharacter) {
        if (output) output += '\n';
        output += `${character}\n`;
        lastCharacter = character;
      }
      output += `${sceneIndex} - ${line}\n`;
    });

    return output;
  };

  const addCharacter = () => {
    const newChar: Character = {
      id: generateId(),
      name: '',
      code: ''
    };
    setCharacters(prev => [...prev, newChar]);
    setEditingCharacterId(newChar.id);
  };

  const updateCharacter = (id: string, field: 'name' | 'code', value: string) => {
    setCharacters(prev => prev.map(char => 
      char.id === id ? { ...char, [field]: value } : char
    ));
  };

  const deleteCharacter = (id: string) => {
    setCharacters(prev => prev.filter(char => char.id !== id));
    if (editingCharacterId === id) {
      setEditingCharacterId(null);
    }
  };

  const handleCharacterDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
    
    // Add a semi-transparent ghost image
    const target = e.currentTarget as HTMLDivElement;
    target.classList.add('dragging');
    
    // Create a custom drag image
    const dragImage = target.cloneNode(true) as HTMLElement;
    dragImage.style.position = 'absolute';
    dragImage.style.top = '-9999px';
    dragImage.style.opacity = '0.8';
    dragImage.style.transform = 'rotate(2deg)';
    document.body.appendChild(dragImage);
    e.dataTransfer.setDragImage(dragImage, 0, 0);
    setTimeout(() => document.body.removeChild(dragImage), 0);
  };

  const handleCharacterDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    const target = e.currentTarget as HTMLDivElement;
    target.classList.remove('dragging');
    
    // Remove drag-over class from all items
    document.querySelectorAll('.character-item').forEach(item => {
      item.classList.remove('drag-over');
    });
  };

  const handleCharacterDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const target = e.currentTarget as HTMLDivElement;
    if (!target.classList.contains('dragging')) {
      target.classList.add('drag-over');
    }
  };

  const handleCharacterDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    const target = e.currentTarget as HTMLDivElement;
    target.classList.remove('drag-over');
  };

  const handleCharacterDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLDivElement;
    target.classList.remove('drag-over');
    
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
    
    if (dragIndex === dropIndex) return;

    setCharacters(prev => {
      const newChars = [...prev];
      const [draggedChar] = newChars.splice(dragIndex, 1);
      newChars.splice(dropIndex, 0, draggedChar);
      return newChars;
    });
  };

  const getCharacterCode = (characterName: string): string => {
    const foundChar = characters.find(char => 
      char.name.trim().toUpperCase() === characterName.trim().toUpperCase()
    );
    return foundChar?.code || characterName;
  };

  const exportCharactersToText = (): string => {
    return characters.map(char => `${char.name}, ${char.code}`).join('\n');
  };

  const importCharactersFromText = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim());
    const newCharacters: Character[] = [];
    
    lines.forEach(line => {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 1) {
        const name = parts[0] || '';
        const code = parts[1] || '';
        if (name) {
          newCharacters.push({
            id: generateId(),
            name,
            code
          });
        }
      }
    });
    
    setCharacters(newCharacters);
    setShowImportModal(false);
    setImportText('');
  };

  const openImportModal = () => {
    setImportText(exportCharactersToText());
    setShowImportModal(true);
  };

  const openKeywordsModal = () => {
    setKeywordsText(keywords.join('\n'));
    setShowKeywordsModal(true);
  };

  const saveKeywords = () => {
    const lines = keywordsText.split('\n').filter(line => line.trim());
    setKeywords(lines);
    setShowKeywordsModal(false);
    setKeywordsText('');
  };

  const handleSceneContentChange = (sceneId: string, newContent: string, cursorPosition: number) => {
    handleContentChange(sceneId, newContent);
    
    // Extrai a palavra atual ao redor do cursor
    const beforeCursor = newContent.slice(0, cursorPosition);
    const afterCursor = newContent.slice(cursorPosition);
    
    // Encontra o início da palavra (último espaço ou quebra de linha antes do cursor)
    const wordStartMatch = beforeCursor.match(/[^\s\n]*$/);
    const currentWord = wordStartMatch ? wordStartMatch[0] : '';
    
    // Mantém sugestões visíveis enquanto a palavra tem 2+ caracteres
    if (currentWord.length >= 2 && keywords.length > 0) {
      const suggestions = keywords.filter(keyword => 
        keyword.toLowerCase().startsWith(currentWord.toLowerCase())
      );
      
      if (suggestions.length > 0) {
        setAutocompletePosition({ sceneId, suggestions });
        setAutocompleteWord(currentWord);
        setAutocompleteSelectedIndex(0); // Reseta índice quando sugestões mudam
      } else {
        setAutocompletePosition(null);
        setAutocompleteWord('');
        setAutocompleteSelectedIndex(0);
      }
    } else {
      setAutocompletePosition(null);
      setAutocompleteWord('');
      setAutocompleteSelectedIndex(0);
    }
  };
  
  const handleAutocompleteNavigate = (direction: 'up' | 'down' | 'close') => {
    if (direction === 'close') {
      setAutocompletePosition(null);
      setAutocompleteWord('');
      setAutocompleteSelectedIndex(0);
      return;
    }
    
    if (!autocompletePosition) return;
    
    const suggestionsCount = autocompletePosition.suggestions.length;
    if (direction === 'down') {
      setAutocompleteSelectedIndex((prev) => (prev + 1) % suggestionsCount);
    } else {
      setAutocompleteSelectedIndex((prev) => (prev - 1 + suggestionsCount) % suggestionsCount);
    }
  };
  
  const handleAutocompleteSelectCurrent = () => {
    if (!autocompletePosition) return;
    
    const selectedSuggestion = autocompletePosition.suggestions[autocompleteSelectedIndex];
    const scene = scenes.find(s => s.id === autocompletePosition.sceneId);
    if (!scene || !selectedSuggestion) return;
    
    // Encontra a textarea da cena ativa
    const textarea = document.querySelector(`[data-scene-id="${autocompletePosition.sceneId}"] textarea`) as HTMLTextAreaElement;
    if (textarea) {
      selectAutocompleteSuggestion(autocompletePosition.sceneId, selectedSuggestion, textarea);
    }
  };

  const selectAutocompleteSuggestion = (sceneId: string, suggestion: string, textarea: HTMLTextAreaElement) => {
    const scene = scenes.find(s => s.id === sceneId);
    if (!scene) return;

    const cursorPos = textarea.selectionStart;
    const content = scene.content;
    const beforeCursor = content.slice(0, cursorPos);
    const afterCursor = content.slice(cursorPos);
    
    // Encontra o início da palavra atual
    const wordStartMatch = beforeCursor.match(/[^\s\n]*$/);
    const currentWord = wordStartMatch ? wordStartMatch[0] : '';
    const wordStartIndex = cursorPos - currentWord.length;
    
    // Substitui a palavra completa pela sugestão
    const newContent = content.slice(0, wordStartIndex) + suggestion + afterCursor;
    
    handleContentChange(sceneId, newContent);
    setAutocompletePosition(null);
    setAutocompleteWord('');
    
    setTimeout(() => {
      const newCursorPos = wordStartIndex + suggestion.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }, 0);
  };

  const prepareAudioDialogues = () => {
    if (!translatedDialogues) {
      alert('Por favor, traduza os diálogos primeiro');
      return;
    }

    const lines = translatedDialogues.split('\n');
    const translationMap: Map<string, string> = new Map();
    
    let currentSceneNum = 0;
    let currentCharacter = '';
    
    lines.forEach((line) => {
      const trimmed = line.trim();
      
      if (/^\d+$/.test(trimmed)) {
        currentSceneNum = parseInt(trimmed, 10);
      } else if (trimmed && trimmed === trimmed.toUpperCase() && !trimmed.startsWith('-')) {
        currentCharacter = trimmed;
      } else if (trimmed.startsWith('-')) {
        const cleanLine = trimmed.replace(/^-\s*/, '').replace(/^["']/, '').replace(/["']$/, '').trim();
        if (cleanLine && currentCharacter && currentSceneNum > 0) {
          const key = `${currentSceneNum}-${currentCharacter}`;
          const existing = translationMap.get(key);
          translationMap.set(key, existing ? `${existing} ${cleanLine}` : cleanLine);
        }
      } else if (/^\d+\s*-/.test(trimmed)) {
        const sceneMatch = trimmed.match(/^(\d+)\s*-\s*(.+)$/);
        if (sceneMatch && currentCharacter) {
          const sceneNum = parseInt(sceneMatch[1], 10);
          const cleanLine = sceneMatch[2].trim();
          const key = `${sceneNum}-${currentCharacter}`;
          const existing = translationMap.get(key);
          translationMap.set(key, existing ? `${existing} ${cleanLine}` : cleanLine);
        }
      }
    });

    // Cria um mapa dos audioDialogues existentes para preservar edições manuais
    const existingDialoguesMap = new Map<string, AudioDialogue>();
    audioDialogues.forEach((dialogue) => {
      const key = `${dialogue.sceneNumber}-${dialogue.character.toUpperCase()}`;
      existingDialoguesMap.set(key, dialogue);
    });

    const preparedDialogues: AudioDialogue[] = [];
    
    scenes.forEach((scene, sceneIndex) => {
      const sceneNumber = sceneIndex + 1;
      
      scene.dialogues.forEach((dialogue) => {
        if (!dialogue.character.trim() || !dialogue.line.trim()) {
          return;
        }

        const key = `${sceneNumber}-${dialogue.character.trim().toUpperCase()}`;
        const translatedLine = translationMap.get(key) || dialogue.line;
        const voiceId = getCharacterCode(dialogue.character);
        
        if (!voiceId) {
          console.warn(`Personagem "${dialogue.character}" não tem Voice ID configurado`);
        }
        
        // Verifica se já existe um diálogo editado pelo usuário
        const existingDialogue = existingDialoguesMap.get(key);
        
        if (existingDialogue) {
          // Preserva a edição do usuário, mas atualiza o originalLine
          preparedDialogues.push({
            ...existingDialogue,
            originalLine: dialogue.line,
            voiceId: voiceId || dialogue.character.trim()
          });
        } else {
          // Novo diálogo
          preparedDialogues.push({
            id: generateId(),
            sceneNumber: sceneNumber,
            character: dialogue.character.trim(),
            line: translatedLine,
            originalLine: dialogue.line,
            voiceId: voiceId || dialogue.character.trim()
          });
        }
      });
    });

    if (preparedDialogues.length === 0) {
      alert('Nenhuma fala encontrada para gerar áudio. Certifique-se de ter cenas com diálogos e personagens configurados.');
      return;
    }

    setAudioDialogues(preparedDialogues);
    const allIds = new Set(preparedDialogues.map(d => d.id));
    setSelectedAudioIds(allIds);
    setCurrentPage('audio');
  };

  const toggleSelectAll = () => {
    if (selectedAudioIds.size === audioDialogues.length) {
      setSelectedAudioIds(new Set());
    } else {
      setSelectedAudioIds(new Set(audioDialogues.map(d => d.id)));
    }
  };

  const toggleAudioSelection = (id: string) => {
    const newSelected = new Set(selectedAudioIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAudioIds(newSelected);
  };

  const updateAudioDialogue = (id: string, newLine: string) => {
    setAudioDialogues(prev => {
      const updated = prev.map(d => 
        d.id === id ? { ...d, line: newLine } : d
      );
      
      // Sincroniza de volta para translatedDialogues
      syncAudioToTranslation(updated);
      
      return updated;
    });
  };

  const syncAudioToTranslation = (audioDialoguesList: AudioDialogue[]) => {
    if (!translatedDialogues || audioDialoguesList.length === 0) return;

    // Agrupa por cena
    const dialoguesByScene = new Map<number, AudioDialogue[]>();
    audioDialoguesList.forEach(dialogue => {
      const sceneDialogues = dialoguesByScene.get(dialogue.sceneNumber) || [];
      sceneDialogues.push(dialogue);
      dialoguesByScene.set(dialogue.sceneNumber, sceneDialogues);
    });

    // Reconstrói o translatedDialogues
    const newLines: string[] = [];
    const sortedScenes = Array.from(dialoguesByScene.keys()).sort((a, b) => a - b);

    sortedScenes.forEach(sceneNumber => {
      const sceneDialogues = dialoguesByScene.get(sceneNumber)!;
      
      newLines.push(sceneNumber.toString());
      newLines.push('');

      sceneDialogues.forEach(dialogue => {
        newLines.push(dialogue.character.toUpperCase());
        newLines.push('');
        newLines.push(`- ${dialogue.line}`);
        newLines.push('');
      });
    });

    setTranslatedDialogues(newLines.join('\n').trim());
  };

  const handleSearch = () => {
    if (!searchTerm || !scriptTextareaRef.current) return;
    
    const textarea = scriptTextareaRef.current;
    const text = textarea.value.toLowerCase();
    const search = searchTerm.toLowerCase();
    const positions: number[] = [];
    
    let index = text.indexOf(search);
    while (index !== -1) {
      positions.push(index);
      index = text.indexOf(search, index + 1);
    }
    
    setSearchResults(positions);
    if (positions.length > 0) {
      setCurrentSearchIndex(0);
      highlightSearchResult(0, positions);
    } else {
      setCurrentSearchIndex(-1);
    }
  };

  const highlightSearchResult = (index: number, positions: number[]) => {
    if (!scriptTextareaRef.current || index < 0 || index >= positions.length) return;
    
    const textarea = scriptTextareaRef.current;
    const pos = positions[index];
    textarea.focus();
    textarea.setSelectionRange(pos, pos + searchTerm.length);
    textarea.scrollTop = Math.max(0, (pos / textarea.value.length) * textarea.scrollHeight - 100);
  };

  const goToNextResult = () => {
    if (searchResults.length === 0) return;
    const nextIndex = (currentSearchIndex + 1) % searchResults.length;
    setCurrentSearchIndex(nextIndex);
    highlightSearchResult(nextIndex, searchResults);
  };

  const goToPreviousResult = () => {
    if (searchResults.length === 0) return;
    const prevIndex = currentSearchIndex - 1 < 0 ? searchResults.length - 1 : currentSearchIndex - 1;
    setCurrentSearchIndex(prevIndex);
    highlightSearchResult(prevIndex, searchResults);
  };

  const translateText = async (text: string) => {
    if (!text.trim()) {
      setTranslatorOutput('');
      return;
    }

    try {
      const langpair = translatorDirection === 'es-pt' ? 'es|pt' : 'pt|es';
      const response = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`
      );
      
      if (!response.ok) {
        throw new Error('Erro ao traduzir');
      }

      const data = await response.json();
      setTranslatorOutput(data.responseData.translatedText || '');
    } catch (error) {
      console.error('Erro na tradução:', error);
      setTranslatorOutput('Erro ao traduzir. Tente novamente.');
    }
  };

  const toggleTranslatorDirection = () => {
    const newDirection = translatorDirection === 'es-pt' ? 'pt-es' : 'es-pt';
    setTranslatorDirection(newDirection);
    const temp = translatorInput;
    setTranslatorInput(translatorOutput);
    setTranslatorOutput(temp);
  };

  const handleTranslatorInput = (value: string) => {
    setTranslatorInput(value);
    
    if (translatorTimerRef.current) {
      clearTimeout(translatorTimerRef.current);
    }

    translatorTimerRef.current = setTimeout(() => {
      translateText(value);
    }, 800);
  };

  const generateAudioWithElevenLabs = async (text: string, voiceId: string): Promise<ArrayBuffer> => {
    if (!elevenLabsApiKey) {
      throw new Error('API Key do ElevenLabs não configurada');
    }

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': elevenLabsApiKey
      },
      body: JSON.stringify({
        text: text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Erro na API ElevenLabs: ${response.status}`);
    }

    return await response.arrayBuffer();
  };

  const generateAllAudios = async () => {
    if (!elevenLabsApiKey) {
      alert('Por favor, configure sua API Key do ElevenLabs primeiro');
      setShowApiKeyInput(true);
      return;
    }

    const selectedDialogues = audioDialogues.filter(d => selectedAudioIds.has(d.id));
    
    if (selectedDialogues.length === 0) {
      alert('Selecione pelo menos uma fala para gerar');
      return;
    }

    setIsGeneratingAudio(true);
    setShowGenerationModal(true);
    cancelGenerationRef.current = false;
    setGenerationStatus({ current: 0, total: selectedDialogues.length, message: 'Iniciando geração...' });
    
    const zip = new JSZip();
    let successCount = 0;
    const failedScenes: number[] = [];

    try {
      for (let i = 0; i < selectedDialogues.length; i++) {
        if (cancelGenerationRef.current) {
          setGenerationStatus({ 
            current: i, 
            total: selectedDialogues.length, 
            message: `Cancelado pelo usuário. ${successCount} áudios gerados até o momento.` 
          });
          break;
        }

        const dialogue = selectedDialogues[i];
        setGenerationStatus({ 
          current: i + 1, 
          total: selectedDialogues.length, 
          message: `Gerando cena ${dialogue.sceneNumber}...` 
        });
        
        try {
          const audioData = await generateAudioWithElevenLabs(dialogue.line, dialogue.voiceId);
          const filename = `${dialogue.sceneNumber}_${dialogue.character.replace(/\s+/g, '_')}.mp3`;
          zip.file(filename, audioData);
          successCount++;
        } catch (error) {
          console.error(`Erro ao gerar áudio para cena ${dialogue.sceneNumber}:`, error);
          if (!failedScenes.includes(dialogue.sceneNumber)) {
            failedScenes.push(dialogue.sceneNumber);
          }
        }

        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (successCount > 0) {
        setGenerationStatus({ 
          current: selectedDialogues.length, 
          total: selectedDialogues.length, 
          message: 'Compactando arquivos...' 
        });
        
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'audios_roteiro.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        let message = `✓ ${successCount} áudios gerados com sucesso!`;
        if (failedScenes.length > 0) {
          failedScenes.sort((a, b) => a - b);
          message += `\n\n✗ ${failedScenes.length} falharam nas cenas: ${failedScenes.join(', ')}`;
        }
        setGenerationStatus({ 
          current: selectedDialogues.length, 
          total: selectedDialogues.length, 
          message 
        });
      } else {
        let message = '✗ Nenhum áudio foi gerado com sucesso.';
        if (failedScenes.length > 0) {
          failedScenes.sort((a, b) => a - b);
          message += `\n\nFalharam todas as cenas: ${failedScenes.join(', ')}`;
        }
        setGenerationStatus({ 
          current: selectedDialogues.length, 
          total: selectedDialogues.length, 
          message 
        });
      }
    } catch (error) {
      console.error('Erro ao gerar áudios:', error);
      setGenerationStatus({ 
        current: 0, 
        total: selectedDialogues.length, 
        message: '✗ Erro ao gerar áudios. Verifique sua API key e tente novamente.' 
      });
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!showSearchBox || searchResults.length === 0) return;
      
      if (e.key === 'ArrowDown' || (e.key === 'Enter' && e.shiftKey === false)) {
        e.preventDefault();
        goToNextResult();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goToPreviousResult();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSearchBox, searchResults, currentSearchIndex]);

  return (
    <div className="app-layout">
      <div className={`left-panel ${leftPanelCollapsed ? 'collapsed' : ''}`}>
        <button
          className="toggle-panel-button"
          onClick={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
          title={leftPanelCollapsed ? 'Expandir' : 'Minimizar'}
        >
          {leftPanelCollapsed ? '›' : '‹'}
        </button>

        {!leftPanelCollapsed && (
          <div className="panel-content">
            <h2>Informação</h2>
            <div className="info-section">
              <p>Cenas: <strong>{scenes.length}</strong></p>
              <p>Falas: <strong>{scenes.reduce((sum, scene) => sum + scene.dialogues.length, 0)}</strong></p>
              <div className="info-buttons">
                <button
                  className={`voice-toggle-button ${voiceButtonsEnabled ? 'enabled' : 'disabled'}`}
                  onClick={() => setVoiceButtonsEnabled(!voiceButtonsEnabled)}
                  title={voiceButtonsEnabled ? 'Desativar gravação de voz' : 'Ativar gravação de voz'}
                >
                  {voiceButtonsEnabled ? '🔴' : '⭕'}
                </button>
                <button
                  className="character-config-button"
                  onClick={() => setCurrentPage(currentPage === 'script' ? 'characters' : 'script')}
                  title={currentPage === 'script' ? 'Personagens' : 'Voltar ao Roteiro'}
                >
                  {currentPage === 'script' ? 'Personagens' : 'Voltar'}
                </button>
                {currentPage === 'script' && (
                  <button
                    className="character-config-button"
                    onClick={openKeywordsModal}
                    title="Palavras"
                  >
                    Palavras
                  </button>
                )}
              </div>
            </div>

            <div className="counter-section">
              <h3>Contador</h3>
              <button
                className="counter-button"
                onClick={handleCounterClick}
                onMouseDown={handleCounterMouseDown}
                onMouseUp={handleCounterMouseUp}
                onMouseLeave={handleCounterMouseUp}
              >
                <div className="counter-display">{counter}</div>
              </button>
            </div>

            <div className="notes-section">
              <h3>Anotações</h3>
              <textarea
                className="notes-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Escreva suas anotações aqui..."
              />
            </div>

            <div className="ideas-section">
              <h3>Ideias de Vídeos</h3>
              <div className="idea-input-container">
                <input
                  type="text"
                  className="idea-input"
                  value={newIdea}
                  onChange={(e) => setNewIdea(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addIdea()}
                  placeholder="Título do vídeo..."
                />
                <button className="add-idea-button" onClick={addIdea}>
                  +
                </button>
              </div>
              <div className="ideas-list">
                {ideas.map((idea, index) => {
                  const urlRegex = /(https?:\/\/[^\s]+)/g;
                  const parts = idea.split(urlRegex);

                  return (
                    <div key={index} className="idea-item">
                      <span className="idea-text">
                        {parts.map((part, i) => {
                          if (part.match(urlRegex)) {
                            return (
                              <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="idea-link">
                                {part}
                              </a>
                            );
                          }
                          return part;
                        })}
                      </span>
                      <button
                        className="delete-idea-button"
                        onClick={() => deleteIdea(index)}
                        title="Deletar ideia"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="script-save-section">
                <h3>Salvar/Carregar Roteiro</h3>
                <div className="idea-input-container">
                  <input
                    type="text"
                    className="idea-input"
                    value={newScriptName}
                    onChange={(e) => setNewScriptName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && saveScript()}
                    placeholder="Nome do roteiro..."
                  />
                  <button className="add-idea-button" onClick={saveScript}>
                    +
                  </button>
                </div>
                <div className="ideas-list">
                  {savedScripts.map((script, index) => (
                    <div key={index} className="idea-item">
                      <span className="idea-text">{script.name}</span>
                      <div className="script-item-actions">
                        <button
                          className="load-script-btn"
                          onClick={() => loadScript(index)}
                          title="Carregar roteiro"
                        >
                          ↓
                        </button>
                        <button
                          className="delete-idea-button"
                          onClick={() => deleteScript(index)}
                          title="Deletar roteiro"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <div className="script-file-actions">
                  <button className="preset-button" onClick={downloadPreset}>
                    Baixar
                  </button>
                  <button 
                    className={`upload-button ${isDraggingOver ? 'dragging-over' : ''}`}
                    onClick={triggerFileUpload}
                    onDragEnter={handleDragEnter}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    Carregar
                  </button>
                </div>
                <button className="clear-script-button" onClick={() => setShowClearModal(true)}>
                  Limpar Roteiro
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="app-container">
        {currentPage === 'script' ? (
          <>
            <h1>Roteiro</h1>

            <div className="scene-list">
            {scenes.map((scene, index) => (
              <SceneBox
                key={scene.id}
                scene={scene}
                index={index}
                totalScenes={scenes.length}
                onContentChange={handleContentChange}
                onDelete={deleteScene}
                onAddDialogue={addDialogue}
                onDialogueChange={handleDialogueChange}
                onDeleteDialogue={deleteDialogue}
                onAddNote={addNote}
                onNoteChange={handleNoteChange}
                onDeleteNote={deleteNote}
                onToggleDuration={toggleDuration}
                onStartRec={startRec}
                onStopRec={stopRec}
                onStartDialogueRec={startDialogueRec}
                onStopDialogueRec={stopDialogueRec}
                onStartCharacterRec={startCharacterRec}
                onStopCharacterRec={stopCharacterRec}
                onMoveUp={moveSceneUp}
                onMoveDown={moveSceneDown}
                onAddSceneAbove={addSceneAbove}
                onAddSceneBelow={addSceneBelow}
                voiceButtonsEnabled={voiceButtonsEnabled}
                characters={characters}
                onSceneContentChange={handleSceneContentChange}
                autocompleteData={autocompletePosition}
                onSelectSuggestion={selectAutocompleteSuggestion}
                autocompleteSelectedIndex={autocompleteSelectedIndex}
                onAutocompleteNavigate={handleAutocompleteNavigate}
                onAutocompleteSelect={handleAutocompleteSelectCurrent}
              />
            ))}
            <button className="add-scene-button" onClick={addScene}>
              +
            </button>
          </div>
          </>
        ) : currentPage === 'characters' ? (
          <>
            <h1>Personagens</h1>
            <div className="characters-list">
              {characters.map((char, index) => (
                <div 
                  key={char.id} 
                  className="character-item"
                  draggable
                  onDragStart={(e) => handleCharacterDragStart(e, index)}
                  onDragEnd={handleCharacterDragEnd}
                  onDragOver={handleCharacterDragOver}
                  onDragLeave={handleCharacterDragLeave}
                  onDrop={(e) => handleCharacterDrop(e, index)}
                >
                  <div className="drag-handle" title="Arrastar para reordenar">
                    ≡
                  </div>
                  <input
                    type="text"
                    className="character-name-input"
                    value={char.name}
                    onChange={(e) => updateCharacter(char.id, 'name', e.target.value)}
                    placeholder="Nome do personagem"
                  />
                  <input
                    type="text"
                    className="character-code-input"
                    value={char.code}
                    onChange={(e) => updateCharacter(char.id, 'code', e.target.value)}
                    placeholder="Código"
                  />
                  <button
                    className="delete-character-button"
                    onClick={() => deleteCharacter(char.id)}
                    title="Deletar personagem"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="characters-actions">
              <button className="add-character-button" onClick={addCharacter}>
                Adicionar
              </button>
              <button className="import-character-button" onClick={openImportModal}>
                Importar
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="audio-gen-header">
              <h1>Geração de Áudio</h1>
              <div className="api-key-section">
                {showApiKeyInput || !elevenLabsApiKey ? (
                  <div className="api-key-input-container">
                    <input
                      type="password"
                      className="api-key-input"
                      value={elevenLabsApiKey}
                      onChange={(e) => setElevenLabsApiKey(e.target.value)}
                      placeholder="Cole sua API Key do ElevenLabs"
                    />
                    <button 
                      className="save-api-key-button"
                      onClick={() => setShowApiKeyInput(false)}
                    >
                      Salvar
                    </button>
                  </div>
                ) : (
                  <button 
                    className="show-api-key-button"
                    onClick={() => setShowApiKeyInput(true)}
                  >
                    Alterar API Key
                  </button>
                )}
              </div>
            </div>

            <div className="audio-controls">
              <button 
                className="select-all-button"
                onClick={toggleSelectAll}
              >
                {selectedAudioIds.size === audioDialogues.length ? 'Desmarcar Todas' : 'Marcar Todas'}
              </button>
              <span className="selected-count">
                {selectedAudioIds.size} de {audioDialogues.length} selecionadas
              </span>
            </div>

            <div className="audio-dialogues-list">
              {audioDialogues.map((dialogue) => (
                <div key={dialogue.id} className="audio-dialogue-item">
                  <input
                    type="checkbox"
                    checked={selectedAudioIds.has(dialogue.id)}
                    onChange={() => toggleAudioSelection(dialogue.id)}
                    className="audio-checkbox"
                  />
                  <div className="audio-dialogue-info">
                    <div className="audio-dialogue-meta">
                      <span className="scene-number">Cena {dialogue.sceneNumber}</span>
                      <span className="character-name">{dialogue.character}</span>
                      <span className="original-line-preview">{dialogue.originalLine}</span>
                    </div>
                    <textarea
                      className="audio-dialogue-text"
                      value={dialogue.line}
                      onChange={(e) => updateAudioDialogue(dialogue.id, e.target.value)}
                      rows={2}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="audio-generate-section">
              <button 
                className="generate-all-button"
                onClick={generateAllAudios}
                disabled={isGeneratingAudio || selectedAudioIds.size === 0}
              >
                {isGeneratingAudio ? 'Gerando...' : `Gerar ${selectedAudioIds.size} Áudios`}
              </button>
            </div>

            <button 
              className="floating-translator-button"
              onClick={() => setShowTranslator(!showTranslator)}
              title="Google Tradutor"
            >
              <img 
                src="https://translate.google.com/favicon.ico" 
                alt="Google Tradutor" 
                className="translator-icon"
              />
            </button>

            {showTranslator && (
              <div className="translator-widget">
                <div className="translator-widget-header">
                  <span className="translator-widget-title">Tradutor</span>
                  <button 
                    className="close-translator-widget"
                    onClick={() => setShowTranslator(false)}
                  >
                    ×
                  </button>
                </div>
                <div className="translator-widget-content">
                  <div className="translator-textarea-container">
                    <textarea 
                      className="translator-input"
                      placeholder={translatorDirection === 'es-pt' ? "Texto em espanhol..." : "Texto em português..."}
                      value={translatorInput}
                      onChange={(e) => handleTranslatorInput(e.target.value)}
                    />
                    <textarea 
                      className="translator-output"
                      placeholder={translatorDirection === 'es-pt' ? "Tradução em português..." : "Tradução em espanhol..."}
                      value={translatorOutput}
                      readOnly
                    />
                  </div>
                  <div className="translator-footer">
                    <span 
                      className="translator-hint"
                      onClick={toggleTranslatorDirection}
                      title="Clique para inverter direção"
                    >
                      {translatorDirection === 'es-pt' ? 'ES → PT' : 'PT → ES'}
                    </span>
                    <a 
                      href={translatorDirection === 'es-pt' 
                        ? "https://translate.google.com/?sl=es&tl=pt" 
                        : "https://translate.google.com/?sl=pt&tl=es"
                      }
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="translator-external-link"
                    >
                      Abrir no Google
                    </a>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

      {scenes.length > 0 && currentPage === 'script' && (
        <div className={`full-script-container ${scriptPanelCollapsed ? 'collapsed' : ''}`}>
          <div className="script-header">
            <div className="script-title-section">
              <h2>Roteiro Final</h2>
              <button
                className="search-toggle-button"
                onClick={() => setShowSearchBox(!showSearchBox)}
                title="Buscar no roteiro"
              >
                ⌕
              </button>
            </div>
            <div className="script-header-right">
              <div className="script-tabs">
                <button
                  className={`tab-button ${activeTab === 'full' ? 'active' : ''}`}
                  onClick={() => setActiveTab('full')}
                >
                  Completo
                </button>
                <button
                  className={`tab-button ${activeTab === 'scenes' ? 'active' : ''}`}
                  onClick={() => setActiveTab('scenes')}
                >
                  Cenas
                </button>
                <button
                  className={`tab-button ${activeTab === 'duration' ? 'active' : ''}`}
                  onClick={() => setActiveTab('duration')}
                >
                  Duração
                </button>
                <button
                  className={`tab-button ${activeTab === 'dialogues' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dialogues')}
                >
                  Falas
                </button>
                <button
                  className={`tab-button ${activeTab === 'notes' ? 'active' : ''}`}
                  onClick={() => setActiveTab('notes')}
                >
                  Anotações
                </button>
              </div>
              <button
                className="toggle-script-button"
                onClick={() => setScriptPanelCollapsed(!scriptPanelCollapsed)}
                title={scriptPanelCollapsed ? 'Expandir' : 'Minimizar'}
              >
                {scriptPanelCollapsed ? 'ˆ' : 'ˇ'}
              </button>
            </div>
          </div>

          {showSearchBox && (
            <div className="search-box-container">
              <input
                type="text"
                className="search-input"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchResults([]);
                  setCurrentSearchIndex(-1);
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Buscar no roteiro..."
                autoFocus
              />
              <button className="search-button" onClick={handleSearch}>
                Buscar
              </button>
              {searchResults.length > 0 && (
                <>
                  <span className="search-results-count">
                    {currentSearchIndex + 1} de {searchResults.length}
                  </span>
                  <button className="search-nav-button" onClick={goToPreviousResult} title="Anterior">
                    ↑
                  </button>
                  <button className="search-nav-button" onClick={goToNextResult} title="Próximo">
                    ↓
                  </button>
                </>
              )}
              <button 
                className="close-search-button" 
                onClick={() => {
                  setShowSearchBox(false);
                  setSearchTerm('');
                  setSearchResults([]);
                  setCurrentSearchIndex(-1);
                }}
              >
                ×
              </button>
            </div>
          )}

          {activeTab === 'full' && (
            <>
              <textarea
                ref={scriptTextareaRef}
                className="full-script-textarea"
                value={formatScenesForExport()}
                rows={20}
                onChange={(e) => handleFullScriptChange(e.target.value)}
              />
              <button className="copy-button" onClick={() => navigator.clipboard.writeText(formatScenesForExport())}>
                Copiar
              </button>
            </>
          )}

          {activeTab === 'scenes' && (
            <>
              <textarea
                className="full-script-textarea"
                value={formatScenesOnly()}
                rows={20}
                readOnly
              />
              <button className="copy-button" onClick={() => navigator.clipboard.writeText(formatScenesOnly())}>
                Copiar
              </button>
            </>
          )}

          {activeTab === 'duration' && (
            <>
              <textarea
                className="full-script-textarea"
                value={formatDurationsOnly()}
                rows={20}
                readOnly
              />
              <button className="copy-button" onClick={() => navigator.clipboard.writeText(formatDurationsOnly())}>
                Copiar
              </button>
            </>
          )}

          {activeTab === 'dialogues' && (
            <>
              <div className="dialogue-translation-section">
                <div className="translation-column">
                  <h3>Português</h3>
                  <textarea
                    className="full-script-textarea"
                    value={formatDialoguesOnly()}
                    rows={20}
                    readOnly
                  />
                  <button className="copy-button" onClick={() => navigator.clipboard.writeText(formatDialoguesOnly())}>
                    Copiar
                  </button>
                </div>

                <div className="translation-column">
                  <h3>Espanhol</h3>
                  <div className="translation-buttons">
                    <button
                      className="translate-button"
                      onClick={translateToSpanish}
                      disabled={isTranslating || scenes.length === 0}
                    >
                      {isTranslating ? 'Traduzindo...' : 'Traduzir'}
                    </button>
                    {translatedDialogues && (
                      <>
                        <button
                          className="translate-button organize-button"
                          onClick={() => {
                            if (isOrganized) {
                              setTranslatedDialogues(originalTranslation);
                              setIsOrganized(false);
                            } else {
                              setOriginalTranslation(translatedDialogues);
                              const organized = organizeTranslatedDialogues(translatedDialogues);
                              setTranslatedDialogues(organized);
                              setIsOrganized(true);
                            }
                          }}
                        >
                          {isOrganized ? 'Desfazer' : 'Organizar'}
                        </button>
                        <button
                          className="translate-button generate-audio-button"
                          onClick={prepareAudioDialogues}
                        >
                          Gerar
                        </button>
                      </>
                    )}
                  </div>
                  {translatedDialogues ? (
                    <div className="translated-lines-list">
                      {translatedDialogues.split('\n').map((line, index) => {
                        const trimmedLine = line.trim();

                        if (trimmedLine.startsWith('-') || trimmedLine.startsWith('"') || /^\d+\s*-/.test(trimmedLine)) {
                          let cleanLine = trimmedLine
                            .replace(/^-\s*/, '')
                            .replace(/^[""]/, '')
                            .replace(/[""]$/, '')
                            .trim();

                          const sceneMatch = cleanLine.match(/^(\d+)\s*-\s*(.+)$/);
                          const displayText = sceneMatch ? cleanLine : cleanLine;
                          const copyText = sceneMatch ? sceneMatch[2] : cleanLine;

                          return (
                            <div
                              key={index}
                              className="translated-line-item"
                              onClick={() => navigator.clipboard.writeText(copyText)}
                              title="Clique para copiar"
                            >
                              <div className="translated-line-text">{displayText}</div>
                            </div>
                          );
                        }

                        if (trimmedLine) {
                          const characterCode = getCharacterCode(trimmedLine);
                          return (
                            <div 
                              key={index} 
                              className="translated-line-header"
                              onClick={() => navigator.clipboard.writeText(characterCode)}
                              title={`Clique para copiar: ${characterCode}`}
                              style={{ cursor: 'pointer' }}
                            >
                              {line}
                            </div>
                          );
                        }

                        return null;
                      })}
                    </div>
                  ) : (
                    <div className="translation-placeholder">
                      Clique em 'Traduzir' para gerar a versão em espanhol
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'notes' && (
            <>
              <div className="notes-section">
                <h3>Anotações das Cenas</h3>
                {scenes.some(scene => scene.notes && scene.notes.length > 0) ? (
                  <div className="notes-list-container">
                    {scenes.map((scene, sceneIndex) => {
                      if (!scene.notes || scene.notes.length === 0) return null;
                      return (
                        <div key={scene.id} className="scene-notes-group">
                          <h4>Cena {sceneIndex + 1}</h4>
                          {scene.notes.map((note) => (
                            <div key={note.id} className="note-item">
                              <p>{note.content || '(Anotação vazia)'}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="notes-placeholder">
                    Nenhuma anotação encontrada. Adicione anotações nas cenas clicando no botão "Nota".
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
      </div>

      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="import-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Importar Personagens</h3>
            <textarea
              className="import-textarea"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Nome, Código"
              rows={15}
            />
            <div className="modal-actions">
              <button className="modal-cancel-button" onClick={() => setShowImportModal(false)}>
                Cancelar
              </button>
              <button className="modal-confirm-button" onClick={() => importCharactersFromText(importText)}>
                Importar
              </button>
            </div>
          </div>
        </div>
      )}

      {showKeywordsModal && (
        <div className="modal-overlay" onClick={() => setShowKeywordsModal(false)}>
          <div className="import-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Configurar Palavras-Chave</h3>
            <textarea
              className="import-textarea"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="Digite uma palavra por linha..."
              rows={15}
            />
            <div className="modal-actions">
              <button className="modal-cancel-button" onClick={() => setShowKeywordsModal(false)}>
                Cancelar
              </button>
              <button className="modal-confirm-button" onClick={saveKeywords}>
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearModal && (
        <div className="modal-overlay" onClick={() => setShowClearModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <p>Tem certeza que deseja limpar todo o roteiro atual?</p>
            <div className="modal-actions">
              <button className="modal-cancel-button" onClick={() => setShowClearModal(false)}>
                Cancelar
              </button>
              <button className="modal-confirm-button" onClick={clearScript}>
                Sim
              </button>
            </div>
          </div>
        </div>
      )}

      {showGenerationModal && (
        <div className="modal-overlay">
          <div className="generation-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Geração de Áudios</h3>
            <div className="generation-progress">
              <div className="progress-bar-container">
                <div 
                  className="progress-bar" 
                  style={{ width: `${(generationStatus.current / generationStatus.total) * 100}%` }}
                ></div>
              </div>
              <div className="progress-text">
                {generationStatus.current} / {generationStatus.total}
              </div>
            </div>
            <div className="generation-message">
              {generationStatus.message.split('\n').map((line, index) => (
                <div key={index}>{line}</div>
              ))}
            </div>
            <div className="modal-actions">
              {isGeneratingAudio ? (
                <button 
                  className="modal-cancel-button" 
                  onClick={() => {
                    cancelGenerationRef.current = true;
                  }}
                >
                  Cancelar
                </button>
              ) : (
                <button 
                  className="modal-cancel-button" 
                  onClick={() => {
                    setShowGenerationModal(false);
                    setGenerationStatus({ current: 0, total: 0, message: '' });
                  }}
                >
                  Fechar
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showTranslationModal && (
        <div className="modal-overlay">
          <div className="generation-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Tradução para Espanhol</h3>
            <div className="generation-progress">
              <div className="progress-bar-container">
                <div 
                  className="progress-bar" 
                  style={{ width: `${translationStatus.total > 0 ? (translationStatus.current / translationStatus.total) * 100 : 0}%` }}
                ></div>
              </div>
              <div className="progress-text">
                {translationStatus.current} / {translationStatus.total}
              </div>
            </div>
            <div className="generation-message">
              {translationStatus.message.split('\n').map((line, index) => (
                <div key={index}>{line}</div>
              ))}
            </div>
            <div className="modal-actions">
              {isTranslating ? (
                <button 
                  className="modal-cancel-button" 
                  disabled
                  style={{ opacity: 0.5, cursor: 'not-allowed' }}
                >
                  Traduzindo...
                </button>
              ) : (
                <button 
                  className="modal-cancel-button" 
                  onClick={() => {
                    setShowTranslationModal(false);
                    setTranslationStatus({ current: 0, total: 0, message: '' });
                  }}
                >
                  Fechar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
