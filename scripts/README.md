# Extraction des gestes pour l'imitation vidéo

## IMPORTANT : Pour que l'avatar imite les vidéos

L'avatar ne peut imiter les signes des vidéos que si `gestures.json` est généré.

1. Installer les dépendances :
   ```
   pip install -r requirements.txt
   ```

2. Exécuter le script (depuis la racine du projet) :
   ```
   python scripts/extract_gestures.py
   ```

3. Le script :
   - Parcourt toutes les vidéos du dossier dictionnaire
   - Extrait les poses MediaPipe (épaules, coudes, poignets) frame par frame
   - Génère `public/gestures.json`

4. Redémarrer l'app React puis dire un mot par voix (ex. "coeur", "main") — l'avatar imitera la vidéo correspondante.
