# Répartition des Tâches - Implémentation Tic-Tac-Toe

## Vue d'ensemble

Ce document liste tous les fichiers à implémenter pour le jeu Tic-Tac-Toe avec la personne responsable de chaque fichier.

---

## 🔵 YASSINE - Backend & Logique de Jeu

### Fichiers Backend - Services Game

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/src/services/game/GameEngine.ts` | 🔴 P0 | Classe abstraite du moteur de jeu avec interfaces | ⏳ À faire |
| `apps/backend/src/services/game/TicTacToe2Players.ts` | 🔴 P0 | Logique complète du mode 1v1 (grille 3x3) | ✅ Fait |
| `apps/backend/src/services/game/TicTacToe3Players.ts` | 🟠 P1 | Logique complète du mode 1v1v1 (grille 4x4) | ⏳ À faire |

### Fichiers Backend - Base de Données

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/src/db/schema.sql` | 🔴 P0 | Modifications: Tables Games, GamePlayers, GameMoves, PlayerStats | ⏳ À faire |

### Fichiers Backend - API REST

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/src/routes/game.ts` (partie REST) | 🟠 P1 | Endpoints REST: /api/game/create, /api/game/rooms, /api/game/history | ⏳ À faire |

### Fichiers Backend - Tests

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/tests/services/game/GameEngine.test.ts` | 🟡 P2 | Tests unitaires du moteur de jeu | ⏳ À faire |
| `apps/backend/tests/services/game/TicTacToe2Players.test.ts` | 🟡 P2 | Tests unitaires du mode 1v1 | ⏳ À faire |
| `apps/backend/tests/services/game/TicTacToe3Players.test.ts` | 🟡 P2 | Tests unitaires du mode 1v1v1 | ⏳ À faire |

---

## 🟢 YAVIER - WebSocket & Synchronisation Temps Réel

### Fichiers Backend - Services Game

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/src/services/game/GameRoom.ts` | 🔴 P0 | Classe de gestion des salles (players, broadcast, état) | ✅ En cours |
| `apps/backend/src/services/game/GameManager.ts` | 🔴 P0 | Singleton gestionnaire global des rooms | ⏳ À faire |

### Fichiers Backend - Routes WebSocket

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/src/routes/game.ts` (partie WebSocket) | 🔴 P0 | Route `/ws/game/:roomId` avec authentification | ⏳ À faire |

### Fichiers Shared Types

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `packages/shared-types/src/schemas/game.ts` | 🟠 P1 | Schemas Zod pour messages WebSocket et types partagés | ⏳ À faire |

### Fichiers Backend - Tests

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/backend/tests/routes/game.test.ts` | 🟡 P2 | Tests d'intégration WebSocket avec clients simulés | ⏳ À faire |
| `apps/backend/tests/services/game/GameRoom.test.ts` | 🟡 P2 | Tests unitaires de GameRoom | ⏳ À faire |
| `apps/backend/tests/services/game/GameManager.test.ts` | 🟡 P2 | Tests unitaires de GameManager | ⏳ À faire |

---

## 🟣 BD - Frontend & Rendu Canvas

### Fichiers Frontend - Hooks

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/frontend/src/hooks/useGame.ts` | 🔴 P0 | Hook WebSocket client pour la gestion du jeu | ⏳ À faire |

### Fichiers Frontend - Composants Game

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/frontend/src/components/game/GameCanvas.tsx` | 🔴 P0 | Rendu HTML5 Canvas (grilles 3x3 et 4x4) | ⏳ À faire |
| `apps/frontend/src/components/game/GameBoard.tsx` | 🔴 P0 | Wrapper du board avec controls | ⏳ À faire |
| `apps/frontend/src/components/game/PlayerList.tsx` | 🟠 P1 | Liste des joueurs avec statuts | ⏳ À faire |
| `apps/frontend/src/components/game/GameStatus.tsx` | 🟠 P1 | Affichage de l'état de la partie | ⏳ À faire |
| `apps/frontend/src/components/game/GameControls.tsx` | 🟠 P1 | Boutons et actions du jeu | ⏳ À faire |
| `apps/frontend/src/components/game/RoomList.tsx` | 🟠 P1 | Liste des salles disponibles pour le lobby | ⏳ À faire |

### Fichiers Frontend - Pages

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/frontend/src/pages/GamePage.tsx` | 🔴 P0 | Page principale du jeu | ⏳ À faire |
| `apps/frontend/src/pages/GameLobbyPage.tsx` | 🟠 P1 | Lobby avec liste des rooms et création | ⏳ À faire |
| `apps/frontend/src/pages/GameStatsPage.tsx` | 🟡 P2 | Page des statistiques du joueur | ⏳ À faire |

### Fichiers Frontend - API Client

| Fichier | Priorité | Description | Statut |
|---------|----------|-------------|--------|
| `apps/frontend/src/lib/gameApi.ts` | 🟠 P1 | Client API REST pour le jeu | ⏳ À faire |

---

## 📊 Résumé par Personne

### YASSINE
- **Total**: 9 fichiers
- **P0**: 3 fichiers (GameEngine.ts, TicTacToe2Players.ts, schema.sql)
- **P1**: 1 fichier (TicTacToe3Players.ts, routes/game.ts REST)
- **P2**: 4 fichiers (Tests)
- **Focus**: Logique métier et persistance

### YAVIER
- **Total**: 7 fichiers
- **P0**: 3 fichiers (GameRoom.ts, GameManager.ts, routes/game.ts WebSocket)
- **P1**: 1 fichier (schemas/game.ts)
- **P2**: 3 fichiers (Tests)
- **Focus**: Infrastructure temps réel et communication

### BD
- **Total**: 12 fichiers
- **P0**: 4 fichiers (useGame.ts, GameCanvas.tsx, GameBoard.tsx, GamePage.tsx)
- **P1**: 6 fichiers (PlayerList, GameStatus, GameControls, RoomList, GameLobbyPage, gameApi.ts)
- **P2**: 1 fichier (GameStatsPage.tsx)
- **Focus**: Interface utilisateur et expérience joueur

---

## 🔄 Dépendances entre les fichiers

### Phase 1 - Fondations (Semaine 1)
```
YASSINE:
  └─ schema.sql (P0)
  └─ GameEngine.ts (P0)
  └─ TicTacToe2Players.ts (P0)

YAVIER:
  └─ GameRoom.ts (P0) [dépend de GameEngine.ts]
  └─ GameManager.ts (P0) [dépend de GameRoom.ts]

BD:
  └─ useGame.ts (P0)
  └─ GameCanvas.tsx (P0)
  └─ GameBoard.tsx (P0)
```

### Phase 2 - Connexion (Semaine 2)
```
YAVIER:
  └─ schemas/game.ts (P1)
  └─ routes/game.ts WebSocket (P0) [dépend de GameManager.ts + schemas/game.ts]

YASSINE:
  └─ routes/game.ts REST (P1) [dépend de schema.sql]

BD:
  └─ GamePage.tsx (P0) [dépend de useGame.ts + GameCanvas.tsx]
  └─ gameApi.ts (P1)
  └─ GameLobbyPage.tsx (P1) [dépend de gameApi.ts]
```

### Phase 3 - Enrichissement (Semaine 3)
```
YASSINE:
  └─ TicTacToe3Players.ts (P1)

BD:
  └─ PlayerList.tsx (P1)
  └─ GameStatus.tsx (P1)
  └─ GameControls.tsx (P1)
  └─ RoomList.tsx (P1)
```

### Phase 4 - Tests & Polish (Semaine 4)
```
YASSINE:
  └─ Tous les tests (P2)

YAVIER:
  └─ Tous les tests (P2)

BD:
  └─ GameStatsPage.tsx (P2)
```

---

## 📝 Notes

- **P0**: Bloquant, doit être fait en priorité
- **P1**: Important, nécessaire pour les fonctionnalités principales
- **P2**: Amélioration, peut être fait après les fonctionnalités de base

