import { useAuth0 } from "@auth0/auth0-react";
import { createContext, useCallback, useContext, useState } from "react";
import { savePreferences } from "./preferences";

const storageKey = "favorites";
const StorageContext = createContext([new Set(), () => {}]);

const parseFavorites = (value) => {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value : [];
};

const readFavorites = () =>
  new Set(parseFavorites(localStorage.getItem(storageKey)));

/** Provides the favorites stored in this browser. */
const Provider = ({ children }) => {
  const [value, setValue] = useState(readFavorites);

  const updateFavorites = useCallback((update) => {
    const current = readFavorites();
    const next = update(current);
    if (next !== current) {
      localStorage.setItem(storageKey, JSON.stringify([...next].sort()));
    }
    setValue(next);
  }, []);

  return (
    <StorageContext.Provider value={[value, updateFavorites]}>
      {children}
    </StorageContext.Provider>
  );
};

const useStorage = () => useContext(StorageContext);

const changedFavorites = new Set();

const useRestoreFavorites = () => {
  const [, setValue] = useStorage();

  return useCallback(
    ({ favorites, removed_favorites }) => {
      const saved = parseFavorites(favorites);

      setValue((current) => {
        const restored = new Set(current);
        for (const id of Array.isArray(removed_favorites)
          ? removed_favorites
          : []) {
          if (!changedFavorites.has(id)) restored.delete(id);
        }
        for (const id of saved) {
          if (!changedFavorites.has(id)) restored.add(id);
        }
        const hasChanges =
          restored.size !== current.size ||
          [...restored].some((id) => !current.has(id));
        return hasChanges ? restored : current;
      });
    },
    [setValue],
  );
};

const useFavorites = () => {
  const [value, setValue] = useStorage();

  const { isAuthenticated, user } = useAuth0();

  const synchronizePreferences = (changes) => {
    if (isAuthenticated) savePreferences(changes, user);
  };

  const add = (item) => {
    changedFavorites.add(item);
    setValue((current) => new Set(current).add(item));
    synchronizePreferences({ add_favorites: [item] });
  };

  const addMany = (items) => {
    const entries = Array.isArray(items) || items instanceof Set ? items : [];
    const existing = readFavorites();
    const additions = new Set();

    entries.forEach((entry) => {
      if (typeof entry !== "string" && typeof entry !== "number") {
        return;
      }

      const normalized = `${entry}`.trim();

      if (normalized && !existing.has(normalized)) {
        additions.add(normalized);
      }
    });

    if (additions.size) {
      additions.forEach((id) => changedFavorites.add(id));
      setValue((current) => new Set([...current, ...additions]));
      synchronizePreferences({ add_favorites: [...additions] });
    }

    return additions.size;
  };

  const remove = (item) => {
    changedFavorites.add(item);
    setValue((current) => {
      const next = new Set(current);
      next.delete(item);
      return next;
    });
    synchronizePreferences({ remove_favorite: item });
  };

  const toggle = (item) => {
    value.has(item) ? remove(item) : add(item);
  };

  return [value, { add, addMany, remove, toggle }];
};

const useFavoriteState = (item) => {
  const [value, { add, remove, toggle }] = useFavorites();
  const i = item;

  const actions = {
    add: () => add(i),
    remove: () => remove(i),
    toggle: () => toggle(i),
  };

  return [value.has(i), actions];
};

export { useFavorites, useFavoriteState, useRestoreFavorites, Provider };
