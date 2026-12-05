import config from "../config";
import localStorageItems from "./localStorageItems";
import { saveStoredPreferences, waitForPreferenceSaves } from "./preferences";

/**
 * Clears and resets localStorage with default preference values,
 * optionally posts preferences for authenticated users, and reloads the page.
 *
 * @param {boolean} isAuthenticated - Indicates if the user is authenticated.
 * @param {Object} user - The authenticated user's information used for posting preferences.
 * @returns {Promise<void>} A promise that resolves once preferences are posted (if applicable) and the page is reloaded.
 */
export const clearAndReload = async (isAuthenticated, user) => {
  const defaults = { ...localStorageItems, item_type: config.item_type };

  saveStoredPreferences(defaults, isAuthenticated ? user : null);
  await waitForPreferenceSaves();
  window.location.reload();
};
