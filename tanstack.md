# TanStack Query - Guide Rapide

## Qu'est-ce que TanStack Query ?

TanStack Query (anciennement React Query) est une bibliothèque pour gérer les données asynchrones dans React. Elle simplifie le fetching, le caching, la synchronisation et la mise à jour des données.

## Installation

```bash
npm install @tanstack/react-query
```

## Configuration de base

### 1. Configurer le QueryClient

```jsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Créer un client
const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <YourApp />
    </QueryClientProvider>
  );
}
```

## useQuery - Récupérer des données

### Exemple simple

```jsx
import { useQuery } from '@tanstack/react-query';

function Users() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await fetch('https://api.example.com/users');
      return response.json();
    }
  });

  if (isLoading) return <div>Chargement...</div>;
  if (error) return <div>Erreur: {error.message}</div>;

  return (
    <ul>
      {data.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

### Exemple avec paramètres

```jsx
function UserProfile({ userId }) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const response = await fetch(`https://api.example.com/users/${userId}`);
      return response.json();
    },
    enabled: !!userId // Ne lance la requête que si userId existe
  });

  if (isLoading) return <div>Chargement...</div>;

  return <div>{user.name}</div>;
}
```

## useMutation - Modifier des données

### Exemple simple

```jsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function CreateUser() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (newUser) => {
      const response = await fetch('https://api.example.com/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });
      return response.json();
    },
    onSuccess: () => {
      // Invalider et refetch les utilisateurs après création
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate({ name: 'Nouveau User' });
  };

  return (
    <form onSubmit={handleSubmit}>
      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Création...' : 'Créer utilisateur'}
      </button>
      {mutation.isError && <div>Erreur: {mutation.error.message}</div>}
      {mutation.isSuccess && <div>Utilisateur créé!</div>}
    </form>
  );
}
```

## Options importantes

### Refetch automatique

```jsx
useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
  staleTime: 5000, // Les données restent "fraîches" pendant 5 secondes
  refetchInterval: 10000, // Refetch toutes les 10 secondes
  refetchOnWindowFocus: true // Refetch quand la fenêtre reprend le focus
});
```

### Gestion du cache

```jsx
useQuery({
  queryKey: ['user', userId],
  queryFn: fetchUser,
  cacheTime: 10 * 60 * 1000, // Garde en cache pendant 10 minutes
  staleTime: 5 * 60 * 1000 // Considère les données fraîches pendant 5 minutes
});
```

## Exemple complet - Todo App

```jsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

function TodoApp() {
  const queryClient = useQueryClient();

  // Récupérer les todos
  const { data: todos, isLoading } = useQuery({
    queryKey: ['todos'],
    queryFn: async () => {
      const res = await fetch('https://api.example.com/todos');
      return res.json();
    }
  });

  // Ajouter un todo
  const addMutation = useMutation({
    mutationFn: async (newTodo) => {
      const res = await fetch('https://api.example.com/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTodo)
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });

  // Supprimer un todo
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await fetch(`https://api.example.com/todos/${id}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });

  if (isLoading) return <div>Chargement...</div>;

  return (
    <div>
      <h1>Mes Todos</h1>
      <button onClick={() => addMutation.mutate({ title: 'Nouveau todo' })}>
        Ajouter un todo
      </button>
      <ul>
        {todos.map(todo => (
          <li key={todo.id}>
            {todo.title}
            <button onClick={() => deleteMutation.mutate(todo.id)}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## Avantages principaux

1. **Cache automatique** - Les données sont mises en cache et réutilisées
2. **Background updates** - Mise à jour en arrière-plan
3. **Gestion des états** - isLoading, isError, isSuccess
4. **Retry automatique** - Réessaie en cas d'échec
5. **Invalidation facile** - Rafraîchit les données quand nécessaire
6. **Pagination & Infinite queries** - Support intégré

## DevTools (optionnel)

Pour débugger facilement:

```bash
npm install @tanstack/react-query-devtools
```

```jsx
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <YourApp />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

## Résumé

- `useQuery` → Récupérer/lire des données
- `useMutation` → Créer/modifier/supprimer des données
- `queryKey` → Identifie uniquement la requête pour le cache
- `invalidateQueries` → Force le rafraîchissement des données

TanStack Query gère automatiquement le cache, le loading, les erreurs et la synchronisation!
