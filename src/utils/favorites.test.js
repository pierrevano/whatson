import { useAuth0 } from "@auth0/auth0-react";
import { act, renderHook } from "@testing-library/react";
import {
  Provider,
  useFavorites,
  useFavoriteState,
  useRestoreFavorites,
} from "./favorites";
import postPreferences from "./postPreferences";
import { waitForPreferenceSaves } from "./preferences";

jest.mock("@auth0/auth0-react", () => ({ useAuth0: jest.fn() }));
jest.mock("./postPreferences");

const user = { email: "user@example.com" };

const renderFavorites = () =>
  renderHook(
    () => {
      const [favorites, { addMany }] = useFavorites();
      const [, { toggle }] = useFavoriteState("movies/101");
      return { favorites, addMany, toggle, restore: useRestoreFavorites() };
    },
    { wrapper: Provider },
  );

describe("favorites sync", () => {
  beforeEach(() => {
    localStorage.clear();
    postPreferences.mockReset().mockResolvedValue(undefined);
    useAuth0.mockReturnValue({ isAuthenticated: true, user });
  });

  it("keeps local favorites when the server list is empty and applies explicit removals", async () => {
    const { result } = renderFavorites();
    act(() =>
      result.current.restore({ favorites: '["movies/11","tvshows/22"]' }),
    );
    act(() => result.current.restore({ favorites: "[]" }));

    expect(result.current.favorites).toEqual(
      new Set(["movies/11", "tvshows/22"]),
    );

    act(() => result.current.restore({ removed_favorites: ["movies/11"] }));
    expect(result.current.favorites).toEqual(new Set(["tvshows/22"]));
    await waitForPreferenceSaves();
    expect(postPreferences).not.toHaveBeenCalled();
  });

  it("preserves favorites stored by another tab when restoring account favorites", () => {
    const { result } = renderFavorites();
    localStorage.setItem("favorites", '["movies/42"]');

    act(() => result.current.restore({ favorites: ["movies/43"] }));

    expect(localStorage.getItem("favorites")).toBe('["movies/42","movies/43"]');
  });

  it("sends only imported additions and the favorite removed with the heart", async () => {
    const { result } = renderFavorites();
    const saved = { favorites: '["movies/101","tvshows/22"]' };
    act(() => result.current.restore(saved));
    localStorage.setItem(
      "favorites",
      '["movies/101","movies/404","tvshows/22"]',
    );

    act(() => {
      expect(
        result.current.addMany([
          "movies/101",
          "movies/303",
          "movies/303",
          "movies/404",
        ]),
      ).toBe(1);
    });
    act(() => result.current.toggle());
    act(() => result.current.restore(saved));
    await waitForPreferenceSaves();

    expect(result.current.favorites).toEqual(
      new Set(["tvshows/22", "movies/303", "movies/404"]),
    );
    expect(postPreferences).toHaveBeenCalledTimes(2);
    expect(postPreferences).toHaveBeenNthCalledWith(
      1,
      { add_favorites: ["movies/303"] },
      user,
    );
    expect(postPreferences).toHaveBeenNthCalledWith(
      2,
      { remove_favorite: "movies/101" },
      user,
    );
  });
});
