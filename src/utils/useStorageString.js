import { useCallback, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import localStorageItems from "./localStorageItems";
import { saveStoredPreferences } from "./preferences";

/**
 * A custom React hook that allows for easy access to a value stored in local storage.
 * @param {string} [key="key"] - The key to use for the local storage item.
 * @param {string} [initialValue=""] - The initial value to use if the key is not found in local storage.
 * @returns An array containing the current value and a function to update the value.
 */
export const useStorageString = (key = "key", initialValue = "") => {
  const initial = () => window.localStorage.getItem(key) ?? initialValue;
  const [value, setValue] = useState(initial);
  const { isAuthenticated, user } = useAuth0();
  const isAccountPreference = Object.hasOwn(localStorageItems, key);
  const preferenceUser = isAuthenticated && isAccountPreference ? user : null;

  const updateValue = useCallback(
    (nextValue) => {
      const next =
        typeof nextValue === "function"
          ? nextValue(window.localStorage.getItem(key) ?? initialValue)
          : nextValue;
      setValue(next);
      if (!isAccountPreference) {
        window.localStorage.setItem(key, next);
      } else if (typeof next === "string") {
        saveStoredPreferences({ [key]: next }, preferenceUser);
      }
    },
    [initialValue, isAccountPreference, key, preferenceUser],
  );

  return [value, updateValue];
};
