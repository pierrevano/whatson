import localStorageItems from "./localStorageItems";
import postPreferences from "./postPreferences";

const editedPreferences = new Set();
let pendingSaves = Promise.resolve();

/**
 * Queues a preference save for the authenticated user.
 * @param {Object} preferences - Preferences to save.
 * @param {Object|null} [user] - Authenticated user.
 * @returns {Promise<void>|undefined} The save promise when signed in.
 */
export const savePreferences = (preferences, user) => {
  if (!user?.email) return;

  pendingSaves = pendingSaves.then(() => postPreferences(preferences, user));
  return pendingSaves;
};

/**
 * Waits for queued preference saves to finish.
 * @returns {Promise<void>}
 */
export const waitForPreferenceSaves = async () => {
  let saves;
  do {
    saves = pendingSaves;
    await saves;
  } while (saves !== pendingSaves);
};

/**
 * Saves preferences locally and syncs them together.
 * @param {Object} preferences - Preferences to save.
 * @param {Object|null} [user] - Authenticated user.
 * @returns {Promise<void>|undefined} The save promise when signed in.
 */
export const saveStoredPreferences = (preferences, user) => {
  for (const [key, value] of Object.entries(preferences)) {
    editedPreferences.add(key);
    localStorage.setItem(key, value);
  }

  return savePreferences(preferences, user);
};

/**
 * Restores saved preferences while preserving edits made on this page.
 * @param {Object} preferences - Saved preferences.
 * @returns {boolean} Whether local storage changed.
 */
export const restorePreferences = (preferences) => {
  let changed = false;
  for (const key of Object.keys(localStorageItems)) {
    const value = preferences[key];
    if (
      typeof value === "string" &&
      !editedPreferences.has(key) &&
      localStorage.getItem(key) !== value
    ) {
      localStorage.setItem(key, value);
      changed = true;
    }
  }
  return changed;
};

/**
 * Sets missing local defaults and initializes the account when signed in.
 * @param {Object|null} [user] - Authenticated user.
 * @returns {Promise<void>|undefined} The account initialization promise when signed in.
 */
export const initializePreferences = (user) => {
  for (const [key, value] of Object.entries(localStorageItems)) {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, value);
    }
  }

  return savePreferences({}, user);
};
