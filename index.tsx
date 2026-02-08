
import React, { useState, useEffect, useRef, Suspense, Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Environment, ContactShadows, PerspectiveCamera, Html, MeshReflectorMaterial } from '@react-three/drei';
import { Mic, Languages, Info, Github, ExternalLink, AlertCircle, RefreshCw, AlertTriangle, Sparkles, Activity, Keyboard, Zap, Database, UserCheck, Settings2, PlayCircle } from 'lucide-react';
import * as THREE from 'three';

const DEFAULT_AVATAR_URL = "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Michelle.glb";

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

interface GestureFrame {
  frame: number;
  landmarks: Landmark[];
}

interface GestureSequence {
  fps: number;
  duration: number;
  frameCount: number;
  frames: GestureFrame[];
}

interface GesturesData {
  version: string;
  fps: number;
  labels: Record<string, GestureSequence>;
}

const L_SHOULDER = 11, L_ELBOW = 13, L_WRIST = 15;
const R_SHOULDER = 12, R_ELBOW = 14, R_WRIST = 16;

// Pose de repos
const REST_ARM_X = 0;
const REST_ARM_Y = 0;
const REST_ARM_Z_LEFT = -0.62;
const REST_ARM_Z_RIGHT = 0.62;
const REST_FOREARM_X = 0;
const REST_FOREARM_Y = 0;
const REST_FOREARM_Z_LEFT = 0;
const REST_FOREARM_Z_RIGHT = 0;
const REST_HAND_X = 0;
const REST_HAND_Y = 0;
const REST_HAND_Z_LEFT = 0;
const REST_HAND_Z_RIGHT = 0;

function normalizeLabel(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function landmarksToRotations(landmarks: Landmark[]) {
  if (!landmarks || landmarks.length < 17) {
    return {
      leftArm: { x: REST_ARM_X, y: 0, z: REST_ARM_Z_LEFT },
      rightArm: { x: REST_ARM_X, y: 0, z: REST_ARM_Z_RIGHT },
      leftForearm: { x: REST_FOREARM_X, z: REST_FOREARM_Z_LEFT },
      rightForearm: { x: REST_FOREARM_X, z: REST_FOREARM_Z_RIGHT }
    };
  }
  const ls = landmarks[L_SHOULDER], le = landmarks[L_ELBOW], lw = landmarks[L_WRIST];
  const rs = landmarks[R_SHOULDER], re = landmarks[R_ELBOW], rw = landmarks[R_WRIST];
  const scaleArm = 2.2, scaleAbduct = 1.5;
  const leftArmX = (ls.y - le.y) * scaleArm;
  const rightArmX = (rs.y - re.y) * scaleArm;
  const leftArmZ = (ls.x - le.x) * scaleAbduct;
  const rightArmZ = (rs.x - re.x) * -scaleAbduct;
  const leftForearmX = (le.y - lw.y) * 1.2;
  const leftForearmZ = (lw.x - le.x) * 0.6;
  const rightForearmX = (re.y - rw.y) * 1.2;
  const rightForearmZ = (rw.x - re.x) * -0.6;
  return {
    leftArm: { x: REST_ARM_X + Math.max(-1.2, Math.min(1.2, leftArmX)), y: 0, z: REST_ARM_Z_LEFT + Math.max(-1, Math.min(1, leftArmZ)) },
    rightArm: { x: REST_ARM_X + Math.max(-1.2, Math.min(1.2, rightArmX)), y: 0, z: REST_ARM_Z_RIGHT + Math.max(-1, Math.min(1, rightArmZ)) },
    leftForearm: { x: REST_FOREARM_X + Math.max(-0.8, Math.min(0.8, leftForearmX)), z: REST_FOREARM_Z_LEFT + Math.max(-0.6, Math.min(0.6, leftForearmZ)) },
    rightForearm: { x: REST_FOREARM_X + Math.max(-0.8, Math.min(0.8, rightForearmX)), z: REST_FOREARM_Z_RIGHT + Math.max(-0.6, Math.min(0.6, rightForearmZ)) }
  };
}

const LERP_SPEED = 0.65;

function Avatar({ url, currentLandmarks, globalIntensity }: { url: string; currentLandmarks: Landmark[] | null; globalIntensity: number }) {
  const { scene } = useGLTF(url);

  useFrame(() => {
    const applyToBone = (child: THREE.Object3D, name: string) => {
      const n = name.toLowerCase();
      const isLeftArm = (n.includes('upperarm') || n === 'leftarm' || (n.includes('arm') && n.includes('left'))) && !n.includes('fore') && !n.includes('lower');
      const isRightArm = (n.includes('upperarm') || n === 'rightarm' || (n.includes('arm') && n.includes('right'))) && !n.includes('fore') && !n.includes('lower');
      const isLeftForearm = (n.includes('forearm') || n.includes('lowerarm') || (n.includes('fore') && n.includes('left'))) && n.includes('left');
      const isRightForearm = (n.includes('forearm') || n.includes('lowerarm') || (n.includes('fore') && n.includes('right'))) && n.includes('right');
      if (isLeftArm) return { type: 'leftArm' as const };
      if (isRightArm) return { type: 'rightArm' as const };
      if (isLeftForearm) return { type: 'leftForearm' as const };
      if (isRightForearm) return { type: 'rightForearm' as const };
      return null;
    };

    if (currentLandmarks && currentLandmarks.length >= 17) {
      const rot = landmarksToRotations(currentLandmarks);
      const apply = (child: THREE.Object3D) => {
        const key = applyToBone(child, child.name);
        if (!key) return;
        if (key.type === 'leftArm') {
          child.rotation.x = THREE.MathUtils.lerp(child.rotation.x, rot.leftArm.x * globalIntensity, LERP_SPEED);
          child.rotation.z = THREE.MathUtils.lerp(child.rotation.z, rot.leftArm.z * globalIntensity, LERP_SPEED);
        } else if (key.type === 'rightArm') {
          child.rotation.x = THREE.MathUtils.lerp(child.rotation.x, rot.rightArm.x * globalIntensity, LERP_SPEED);
          child.rotation.z = THREE.MathUtils.lerp(child.rotation.z, rot.rightArm.z * globalIntensity, LERP_SPEED);
        } else if (key.type === 'leftForearm') {
          child.rotation.x = THREE.MathUtils.lerp(child.rotation.x, rot.leftForearm.x * globalIntensity, LERP_SPEED);
          child.rotation.z = THREE.MathUtils.lerp(child.rotation.z, rot.leftForearm.z * globalIntensity, LERP_SPEED);
        } else if (key.type === 'rightForearm') {
          child.rotation.x = THREE.MathUtils.lerp(child.rotation.x, rot.rightForearm.x * globalIntensity, LERP_SPEED);
          child.rotation.z = THREE.MathUtils.lerp(child.rotation.z, rot.rightForearm.z * globalIntensity, LERP_SPEED);
        }
      };
      scene.traverse((child) => { if (child instanceof THREE.Object3D) apply(child); });
      let skinned: THREE.Object3D | null = null;
      scene.traverse((c: any) => { if (c.type === 'SkinnedMesh' && c.skeleton?.bones) skinned = c; });
      if (skinned && (skinned as any).skeleton?.bones) {
        (skinned as any).skeleton.bones.forEach((bone: THREE.Object3D) => apply(bone));
      }
    } else {
      scene.traverse((child) => {
        if (!(child instanceof THREE.Object3D)) return;
        const name = child.name.toLowerCase();
        if ((name.includes('upperarm') || name.includes('arm')) && !name.includes('fore') && !name.includes('lower')) {
          child.rotation.set(REST_ARM_X, REST_ARM_Y, name.includes('left') ? REST_ARM_Z_LEFT : REST_ARM_Z_RIGHT);
        }
        if (name.includes('forearm') || name.includes('lowerarm')) {
          child.rotation.set(REST_FOREARM_X, REST_FOREARM_Y, name.includes('left') ? REST_FOREARM_Z_LEFT : REST_FOREARM_Z_RIGHT);
        }
        if (name.includes('hand') || name.includes('finger')) {
          child.rotation.set(REST_HAND_X, REST_HAND_Y, name.includes('left') ? REST_HAND_Z_LEFT : REST_HAND_Z_RIGHT);
        }
      });
    }
  });

  return (
    <group rotation={[0, -0.25, 0]}>
      <primitive object={scene} scale={0.85} position={[0, -1.0, 0]} />
    </group>
  );
}

function App() {
  const [avatarUrl, setAvatarUrl] = useState(DEFAULT_AVATAR_URL);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [gesturesData, setGesturesData] = useState<GesturesData | null>(null);
  const [labelSequence, setLabelSequence] = useState<{ label: string; frames: GestureFrame[]; fps: number }[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [activeLabelIndex, setActiveLabelIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testLabel, setTestLabel] = useState("");
  const [globalIntensity, setGlobalIntensity] = useState(1.0);
  const [predictedVideoTitle, setPredictedVideoTitle] = useState<string | null>(null);
  const [capturedWord, setCapturedWord] = useState<string>("");
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [errorType, setErrorType] = useState<'network' | 'offline' | null>(null);
  const frameTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);
  const keepListeningRef = useRef(false);
  const lastProcessedRef = useRef<string>("");
  const isNetworkErrorRef = useRef(false);
  const manualInputRef = useRef<HTMLDivElement>(null);
  const manualInputFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    fetch("/gestures.json")
      .then((r) => r.json())
      .then((data) => setGesturesData(data))
      .catch(() => setGesturesData({ version: "1.0", fps: 15, labels: {} }));
  }, []);

  useEffect(() => {
    return () => {
      keepListeningRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) {}
        recognitionRef.current = null;
      }
    };
  }, []);

  const findMatchingLabel = (text: string): string | null => {
    if (!gesturesData?.labels) return null;
    const normalized = normalizeLabel(text);
    if (!normalized) return null;
    if (gesturesData.labels[normalized]) return normalized;
    for (const key of Object.keys(gesturesData.labels)) {
      if (key === normalized) return key;
      if (key.includes(normalized) || normalized.includes(key)) return key;
      if (normalized.replace(/\s/g, "") === key.replace(/\s/g, "")) return key;
    }
    return null;
  };

  const processLabel = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (lastProcessedRef.current === trimmed) return;
    lastProcessedRef.current = trimmed;

    setCapturedWord(trimmed);
    const labels = gesturesData?.labels;
    const parts = trimmed.split(/[\s,;]+/).map((p) => p.trim()).filter(Boolean);
    const sequence: { label: string; frames: GestureFrame[]; fps: number }[] = [];
    if (labels) {
      for (const part of parts) {
        const match = findMatchingLabel(part);
        if (match && labels[match]) {
          sequence.push({ label: match, frames: labels[match].frames, fps: labels[match].fps });
        }
      }
    }
    if (sequence.length > 0) {
      setPredictedVideoTitle(sequence.map((s) => s.label).join(", "));
      setLabelSequence(sequence);
      setActiveLabelIndex(0);
      setCurrentFrameIndex(0);
      setError(null);
    } else {
      setPredictedVideoTitle(null);
      setError(`Aucun signe pour « ${trimmed} ». Les signes disponibles correspondent aux titres des vidéos du dictionnaire (ex. coeur, main, accouchement). Lancez scripts/extract_gestures.py pour extraire les gestes à partir de ces vidéos.`);
    }
  };

  useEffect(() => {
    if (labelSequence.length === 0 || activeLabelIndex === null) return;
    const seq = labelSequence;
    const idx = activeLabelIndex;
    const current = seq[idx];
    if (!current || current.frames.length === 0) return;
    const intervalMs = 1000 / current.fps;
    frameTimerRef.current = setInterval(() => {
      setCurrentFrameIndex((prev) => {
        if (prev + 1 < current.frames.length) return prev + 1;
        if (idx + 1 < seq.length) {
          setActiveLabelIndex(idx + 1);
          return 0;
        }
        setActiveLabelIndex(null);
        setLabelSequence([]);
        return 0;
      });
    }, intervalMs);
    return () => {
      if (frameTimerRef.current) clearInterval(frameTimerRef.current);
      frameTimerRef.current = null;
    };
  }, [labelSequence, activeLabelIndex]);

  const currentSeq = activeLabelIndex !== null ? labelSequence[activeLabelIndex] : null;
  const currentFrame = currentSeq?.frames[currentFrameIndex];
  const currentLandmarks: Landmark[] | null =
    currentSeq && currentFrame && Array.isArray(currentFrame.landmarks)
      ? currentFrame.landmarks
      : null;

  const startSpeechToText = async () => {
    if (isListening) {
      keepListeningRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) {}
        recognitionRef.current = null;
      }
      setIsListening(false);
      return;
    }

    setError(null);
    setErrorType(null);
    isNetworkErrorRef.current = false;
    if (!navigator.onLine) {
      setErrorType('offline');
      setError("Pas de connexion. Utilisez la saisie manuelle ci-dessous.");
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Web Speech API non supportée. Utilisez Chrome ou Edge.");
      return;
    }
    if (!window.isSecureContext) {
      setError("Microphone nécessite HTTPS ou localhost.");
      return;
    }
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (permErr: any) {
      setError("Microphone refusé. Autorisez l'accès dans les paramètres du navigateur.");
      return;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }

    const startRecognition = () => {
      keepListeningRef.current = true;
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = "fr-FR";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        lastProcessedRef.current = "";
        setIsListening(true);
        setTranscript("Écoute... dites un mot (ex: coeur, main, accouchement).");
      };

      recognition.onresult = (e: any) => {
        let fullText = "";
        for (let i = 0; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) fullText += (fullText ? " " : "") + (r[0]?.transcript?.trim() || "");
        }
        const last = e.results[e.results.length - 1];
        const displayText = fullText + (last?.isFinal ? "" : " " + (last?.[0]?.transcript || "") + "…");
        setTranscript(displayText || "Écoute...");
        if (fullText.trim()) processLabel(fullText.trim());
      };

      recognition.onerror = (e: any) => {
        if (e.error === "aborted") return;
        setIsListening(false);
        keepListeningRef.current = false;
        recognitionRef.current = null;
        if (e.error === "no-speech") {
          setTranscript("Aucune parole détectée. Parlez maintenant.");
          return;
        }
        if (e.error === "network") {
          isNetworkErrorRef.current = true;
          setErrorType('network');
          setError(
            navigator.onLine
              ? "Service vocal indisponible. Utilisez la saisie manuelle ci-dessous ou réessayez."
              : "Pas de connexion. Utilisez la saisie manuelle ci-dessous."
          );
          return;
        }
        setErrorType(null);
        const msg: Record<string, string> = {
          "not-allowed": "Microphone refusé. Autorisez l'accès.",
          "audio-capture": "Aucun microphone détecté.",
        };
        setError(msg[e.error] || `Erreur: ${e.error}`);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (keepListeningRef.current) {
          setTimeout(() => {
            try {
              recognition.start();
              setIsListening(true);
            } catch (_) {}
          }, 150);
        }
      };

      try {
        recognition.start();
      } catch (err) {
        setError("Impossible de démarrer le micro.");
        setIsListening(false);
        keepListeningRef.current = false;
        recognitionRef.current = null;
      }
    };

    const _unused = () => {
      setError(
        "La reconnaissance vocale (Chrome) envoie l’audio sur Internet. Vérifiez votre connexion, désactivez VPN/proxy si besoin, puis réessayez."
      );
    };

    startRecognition();
  };

  const handleTestLabel = () => {
    if (testLabel.trim()) {
      setError(null);
      setErrorType(null);
      processLabel(testLabel.trim());
    }
  };

  const getVocalErrorMessage = (): string => {
    if (!error) return '';
    if (errorType === 'offline') return "Vous êtes hors ligne. La reconnaissance vocale nécessite Internet. Utilisez la saisie manuelle ci-dessous.";
    if (errorType === 'network') return isOnline
      ? "Le service vocal (Chrome) est indisponible. Utilisez la saisie manuelle ci-dessous ou réessayez."
      : "Pas de connexion. Utilisez la saisie manuelle ci-dessous.";
    return error;
  };

  const goToManualInput = () => {
    setError(null);
    setErrorType(null);
    manualInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => manualInputFieldRef.current?.focus(), 300);
  };

  return (
    <div className="min-h-screen text-white flex flex-col font-['Inter']">
      <header className="relative z-20 px-6 lg:px-10 py-5 flex justify-between items-center border-b border-white/[0.06] backdrop-blur-xl bg-black/40">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <UserCheck size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white">Avaturn Bridge</h1>
            <p className="text-[11px] text-gray-500 uppercase tracking-wider">Langue des signes</p>
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-12 relative z-10 overflow-auto">
        <div className="col-span-12 lg:col-span-8 flex items-center justify-center p-4 lg:p-6">
          <div className="w-full max-w-4xl h-[65vh] lg:h-[70vh] rounded-2xl overflow-hidden canvas-container">
            <Canvas camera={{ position: [0, 0, 4], fov: 45 }} gl={{ antialias: true, alpha: true }}>
              <ambientLight intensity={0.4} />
              <directionalLight position={[5, 5, 5]} intensity={1.2} />
              <Suspense fallback={null}>
                <Avatar url={avatarUrl} currentLandmarks={currentLandmarks} globalIntensity={globalIntensity} />
                <OrbitControls enablePan={false} minDistance={2} maxDistance={8} />
                <Environment preset="studio" />
              </Suspense>
            </Canvas>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 p-5 lg:p-6 lg:border-l border-white/[0.06] lg:bg-black/20">
          {!isOnline && (
            <div className="flex items-center gap-2 text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3">
              <span>Vous êtes hors ligne. Utilisez la <strong>saisie manuelle</strong> ci-dessous pour faire signer l’avatar.</span>
            </div>
          )}

          {gesturesData && Object.keys(gesturesData.labels).length === 0 && (
            <div className="flex flex-col gap-2 text-amber-400/90 text-sm bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
              <span className="font-medium">Aucun geste chargé — l'avatar ne peut pas signer.</span>
              <span className="text-xs">Dans le terminal, à la racine du projet : <code className="bg-black/30 px-1.5 py-0.5 rounded">python scripts/extract_gestures.py</code></span>
            </div>
          )}

          {error && (
            <div className="flex flex-col gap-3 text-amber-400 text-sm bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
                <span className="flex-1">{getVocalErrorMessage()}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(errorType === 'network' || errorType === 'offline') && (
                  <button
                    type="button"
                    onClick={goToManualInput}
                    className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-medium transition-colors"
                  >
                    Aller à la saisie manuelle
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setError(null); setErrorType(null); startSpeechToText(); }}
                  className="px-4 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-medium transition-colors"
                >
                  Réessayer
                </button>
                <button
                  type="button"
                  onClick={() => { setError(null); setErrorType(null); }}
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-gray-300 font-medium transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}

          {/* Bouton vocal — carte principale */}
          <div className="card-panel rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-violet-500/30 flex items-center justify-center border border-white/10">
                  <Mic size={20} className="text-indigo-300" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Vocal</h2>
                  <p className="text-[11px] text-gray-500">Parlez, l’avatar signe</p>
                </div>
              </div>
            </div>

            {/* Gros bouton micro */}
            <div className="flex flex-col items-center gap-4">
              <button
                onClick={startSpeechToText}
                disabled={!isOnline}
                className={`btn-vocal w-20 h-20 rounded-full flex items-center justify-center ${
                  !isOnline
                    ? 'bg-gray-600 cursor-not-allowed opacity-60'
                    : isListening
                      ? 'bg-red-500 text-white listening'
                      : 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30'
                }`}
                title={isListening ? 'Arrêter l’écoute' : 'Démarrer l’écoute'}
              >
                <Mic size={32} strokeWidth={2.5} />
              </button>
              <span className="text-xs font-medium text-gray-400">
                {!isOnline ? 'Connexion Internet requise pour le vocal' : isListening ? 'Écoute… cliquez pour arrêter' : 'Cliquez pour parler'}
              </span>
            </div>

            <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-4 py-3 min-h-[44px]">
              <p className="text-xs text-gray-500 mb-1">Transcription</p>
              <p className="text-sm text-gray-300">
                {transcript || 'Aucune parole encore. Dites un mot (ex. cœur, main, accouchement).'}
              </p>
            </div>

            {capturedWord && (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Mot capté</p>
                <p className="text-white font-semibold">{capturedWord}</p>
              </div>
            )}
            {predictedVideoTitle && (
              <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 px-4 py-3 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">Vidéo prédite</p>
                <p className="text-indigo-100 font-semibold">{predictedVideoTitle}</p>
                {activeLabelIndex !== null && labelSequence[activeLabelIndex] && (
                  <p className="text-xs text-indigo-400/80 mt-1">
                    Frame {currentFrameIndex + 1} / {labelSequence[activeLabelIndex].frames.length}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Saisie manuelle — fonctionne sans Internet */}
          <div ref={manualInputRef} className="card-panel rounded-2xl p-4 space-y-3 scroll-mt-4">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Saisie manuelle</label>
              <p className="text-[10px] text-emerald-500/90 mt-0.5">Fonctionne sans Internet</p>
            </div>
            <div className="flex gap-2">
              <input
                ref={manualInputFieldRef}
                type="text"
                value={testLabel}
                onChange={(e) => setTestLabel(e.target.value)}
                placeholder="Ex: coeur, main, accouchement…"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20"
              />
              <button
                onClick={handleTestLabel}
                className="px-4 py-2.5 rounded-xl bg-indigo-500/90 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
              >
                Tester
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
