# Instructions pour l'agent

## Utilisation obligatoire du graphe Graphify

Ce projet dispose d'un graphe de connaissances Graphify dans `graphify-out/`. **Tu DOIS l'utiliser avant de lire les fichiers sources.**

### Workflow obligatoire

1. **En premier**, lis `graphify-out/GRAPH_REPORT.md` pour comprendre l'architecture, les communautés de modules, et les "God Nodes" (abstractions centrales).
2. **Identifie les fichiers pertinents** grâce aux communautés et relations du graphe. Par exemple :
   - Bug de transcription → Community "Speech Transcription" → `src/stt-service.js`
   - Bug de formatage → Community "Formatting Service" → `src/formatting-service.js`
   - Bug de raccourcis → Community "Shortcut Handling" → `src/shortcut.js`
   - Bug de config → Community "Configuration Module" → `src/config.js`
3. **Ne lis que les fichiers ciblés** identifiés par le graphe. Ne scanne pas tout le projet.
4. Si tu as besoin de comprendre les relations précises entre modules, consulte `graphify-out/graph.json`.

### Ce que tu ne dois PAS faire

- Ne lis PAS tous les fichiers du projet pour comprendre l'architecture — le graphe l'a déjà fait.
- Ne fais PAS de Grep/Glob exploratoire sur tout le projet si le graphe te donne déjà la réponse.
- N'ignore PAS le graphe pour aller directement dans les fichiers sources.

### Maintenance du graphe

Après des modifications significatives du code, rappelle à l'utilisateur de mettre à jour le graphe :
```
/graphify . --update
```
