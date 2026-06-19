import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { errorMessage, searchProjects } from '../../utils/api';
import { favoritesStore } from '../../utils/storage';
import type { Favorite, Project } from '../../utils/types';

export function ProjectsView() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Project[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    favoritesStore.getValue().then(setFavorites);
    const unwatch = favoritesStore.watch(setFavorites);

    return () => unwatch();
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    const q = query.trim();

    if (q.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);

      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        setError(null);
        setResults(await searchProjects(q));
      } catch (e) {
        setError(errorMessage(e, 'Error searching.'));
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const isFavorite = (wuid: string) => favorites.some((favourite) => favourite.wuid === wuid);

  const addFavorite = async (p: Project) => {
    if (isFavorite(p.wuid)) return;
    await favoritesStore.setValue([...favorites, { wuid: p.wuid, name: p.name }]);
  };

  const removeFavorite = async (wuid: string) => {
    await favoritesStore.setValue(favorites.filter((favourite) => favourite.wuid !== wuid));
  };

  return (
    <>
      <Card>
        <CardTitle>Search Project</CardTitle>
        <Input
          type="search"
          placeholder="Enter project name (min. 2 characters)…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {loading && <p className="text-[13px] text-muted-foreground">Searching…</p>}
        {error && <p className="text-[13px] text-destructive">{error}</p>}
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {results.map((project) => (
            <li
              key={project.id}
              className="flex items-center gap-2 rounded-md border bg-background px-3 py-2"
            >
              <span className="min-w-0 flex-1">
                <strong>{project.name}</strong>{' '}
                <span className="text-muted-foreground">— {project.wuid}</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => addFavorite(project)}
                disabled={isFavorite(project.wuid)}
              >
                {isFavorite(project.wuid) ? 'In favorites' : 'Add to favorites'}
              </Button>
            </li>
          ))}
          {!loading && !error && query.trim().length >= 2 && results.length === 0 && (
            <li className="text-[13px] text-muted-foreground">No results</li>
          )}
        </ul>
      </Card>

      <Card>
        <CardTitle>Favorites ({favorites.length})</CardTitle>
        {favorites.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No favorites added.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {favorites.map((favourite) => (
              <li
                key={favourite.wuid}
                className="flex items-center gap-2 rounded-md border bg-background px-3 py-2"
              >
                <span className="min-w-0 flex-1">
                  <strong>{favourite.name}</strong>{' '}
                  <span className="text-muted-foreground">— {favourite.wuid}</span>
                </span>
                <Button variant="neutral" size="sm" onClick={() => removeFavorite(favourite.wuid)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
