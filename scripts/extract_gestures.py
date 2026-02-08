"""
Extrait les poses MediaPipe de toutes les vidéos du dictionnaire
et exporte un fichier JSON pour l'animation de l'avatar React.
Utilise MediaPipe Tasks API (PoseLandmarker).
"""
import os
import json
import unicodedata
import urllib.request
import cv2
import mediapipe as mp
from mediapipe.tasks.python.vision import PoseLandmarker, PoseLandmarkerOptions
try:
    from mediapipe.tasks.python.vision import VisionRunningMode
except ImportError:
    from mediapipe.tasks.python.vision.core.vision_task_running_mode import VisionTaskRunningMode as VisionRunningMode

# Chemins
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
DICTIONNAIRE_PATH = os.path.join(
    PROJECT_ROOT,
    "DICTIONNAIRE MÉDICAL EN LANGUE DES SIGNES TUNISIENNE _AVST_"
)
OUTPUT_PATH = os.path.join(PROJECT_ROOT, "public", "gestures.json")
MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
MODEL_PATH = os.path.join(SCRIPT_DIR, "pose_landmarker_lite.task")


def ensure_model():
    """Télécharge le modèle si nécessaire."""
    if not os.path.exists(MODEL_PATH):
        print("Téléchargement du modèle MediaPipe Pose Landmarker...")
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
        print("Modèle téléchargé.")


def normalize_label(name: str) -> str:
    """Normalise un nom de fichier pour en faire une clé (label)."""
    base = os.path.splitext(name)[0].strip()
    base = unicodedata.normalize("NFD", base)
    base = "".join(c for c in base if unicodedata.category(c) != "Mn")
    base = base.lower().strip()
    return base


def collect_video_paths() -> dict[str, str]:
    """Collecte tous les chemins vidéo et retourne {label: path}."""
    result = {}
    for root, _, files in os.walk(DICTIONNAIRE_PATH):
        for f in files:
            if f.lower().endswith(".mp4"):
                path = os.path.join(root, f)
                label = normalize_label(f)
                result[label] = path
    return result


def extract_poses_from_video(
    video_path: str, landmarker: PoseLandmarker, start_timestamp_ms: int = 0, fps_limit: int = 15
) -> tuple[dict | None, int]:
    """
    Extrait les landmarks MediaPipe frame par frame.
    start_timestamp_ms: timestamp de départ (doit croître entre les vidéos).
    fps_limit: sous-échantillonne pour réduire la taille du JSON (ex: 15 fps).
    Retourne (données ou None, prochain timestamp_ms à utiliser).
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return None, start_timestamp_ms

    video_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    frame_interval = max(1, int(video_fps / fps_limit))
    frames = []
    frame_idx = 0
    read_idx = 0
    timestamp_ms = start_timestamp_ms
    step_ms = int(1000 / fps_limit)

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if read_idx % frame_interval != 0:
            read_idx += 1
            continue

        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        result = landmarker.detect_for_video(mp_image, timestamp_ms)

        landmarks_list = []
        if result.pose_landmarks and len(result.pose_landmarks) > 0:
            for lm in result.pose_landmarks[0]:
                v = getattr(lm, "visibility", 1.0) if hasattr(lm, "visibility") else 1.0
                landmarks_list.append({
                    "x": round(lm.x, 4),
                    "y": round(lm.y, 4),
                    "z": round(lm.z, 4),
                    "visibility": round(v, 4)
                })
        else:
            landmarks_list = [{"x": 0, "y": 0, "z": 0, "visibility": 0}] * 33

        frames.append({"frame": frame_idx, "landmarks": landmarks_list})
        frame_idx += 1
        read_idx += 1
        timestamp_ms += step_ms

    cap.release()
    if not frames:
        return None, start_timestamp_ms

    duration = len(frames) / fps_limit
    data = {
        "fps": fps_limit,
        "duration": round(duration, 2),
        "frameCount": len(frames),
        "frames": frames
    }
    return data, timestamp_ms


def main():
    ensure_model()
    options = PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=MODEL_PATH),
        running_mode=VisionRunningMode.VIDEO,
        min_pose_detection_confidence=0.5,
        min_tracking_confidence=0.5
    )
    landmarker = PoseLandmarker.create_from_options(options)

    try:
        videos = collect_video_paths()
        print(f"Trouvé {len(videos)} vidéos dans le dictionnaire.")

        labels = {}
        next_timestamp_ms = 0
        for i, (label, path) in enumerate(videos.items()):
            print(f"[{i+1}/{len(videos)}] {label} ... ", end="", flush=True)
            data, next_timestamp_ms = extract_poses_from_video(path, landmarker, next_timestamp_ms)
            if data:
                labels[label] = data
                print(f"OK ({data['frameCount']} frames)")
            else:
                print("SKIP (échec)")

        os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
        output = {
            "version": "1.0",
            "fps": 15,
            "labels": labels
        }
        with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
            json.dump(output, f, ensure_ascii=False, separators=(",", ":"))

        print(f"\nExporté vers {OUTPUT_PATH} ({len(labels)} labels)")
    finally:
        landmarker.close()


if __name__ == "__main__":
    main()
