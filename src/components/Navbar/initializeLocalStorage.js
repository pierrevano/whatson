import { getPreferences } from "utils/getPreferences";
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect } from "react";
import { useRestoreFavorites } from "utils/favorites";
import {
  initializePreferences,
  restorePreferences,
  waitForPreferenceSaves,
} from "utils/preferences";

/**
 * Custom hook to initialize localStorage and save user preferences.
 *
 * @returns {void}
 */
function initializeLocalStorage() {
  const { isAuthenticated, user } = useAuth0();
  const { data, statusCode } = getPreferences(isAuthenticated, user);
  const restoreFavorites = useRestoreFavorites();

  useEffect(() => {
    if (isAuthenticated && user && user.email) {
      if (statusCode === 200 && data?.email === user.email) {
        restoreFavorites(data);
        if (restorePreferences(data)) {
          waitForPreferenceSaves().then(() => window.location.reload());
        }
      } else if (statusCode === 404) {
        initializePreferences(user);
      }
    } else if (!isAuthenticated) {
      initializePreferences();
    }
  }, [data, isAuthenticated, restoreFavorites, statusCode, user]);
}

export default initializeLocalStorage;
