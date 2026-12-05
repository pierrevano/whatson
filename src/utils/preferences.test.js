import { useAuth0 } from "@auth0/auth0-react";
import { act, renderHook } from "@testing-library/react";
import { useOrderBySelection } from "components/Navbar/useOrderBySelection";
import postPreferences from "./postPreferences";
import {
  initializePreferences,
  restorePreferences,
  savePreferences,
  waitForPreferenceSaves,
} from "./preferences";
import { useStorageString } from "./useStorageString";

jest.mock("@auth0/auth0-react", () => ({ useAuth0: jest.fn() }));
jest.mock("./postPreferences");

const user = { email: "user@example.com" };

describe("preferences", () => {
  beforeEach(() => {
    localStorage.clear();
    postPreferences.mockReset().mockResolvedValue(undefined);
    useAuth0.mockReturnValue({ isAuthenticated: true, user });
  });

  it("saves only the edited filter and preserves it when older preferences arrive", async () => {
    localStorage.setItem("genres", "Drama");
    localStorage.setItem("directors", "Christopher Nolan");
    const { result } = renderHook(() => useStorageString("genres"));

    await waitForPreferenceSaves();
    expect(postPreferences).not.toHaveBeenCalled();

    act(() => result.current[1](""));
    await waitForPreferenceSaves();
    expect(postPreferences).toHaveBeenCalledTimes(1);
    expect(postPreferences).toHaveBeenCalledWith({ genres: "" }, user);

    restorePreferences({ genres: "Drama", directors: null, status: "Ended" });
    expect(localStorage.getItem("genres")).toBe("");
    expect(localStorage.getItem("directors")).toBe("Christopher Nolan");
    expect(localStorage.getItem("status")).toBe("Ended");
  });

  it("keeps local search and page setters stable when sign-in finishes", () => {
    useAuth0.mockReturnValue({ isAuthenticated: false });
    const { result, rerender } = renderHook(() => {
      const [, setSearch] = useStorageString("search", "");
      const [, setPage] = useStorageString("page", "1");
      return { setSearch, setPage };
    });
    const { setSearch, setPage } = result.current;

    useAuth0.mockReturnValue({ isAuthenticated: true, user });
    rerender();

    expect(result.current.setSearch).toBe(setSearch);
    expect(result.current.setPage).toBe(setPage);
  });

  it("initializes the account without sending defaults or replacing local values", async () => {
    localStorage.setItem("genres", "Drama");

    await initializePreferences(user);

    expect(localStorage.getItem("genres")).toBe("Drama");
    expect(postPreferences).toHaveBeenCalledTimes(1);
    expect(postPreferences).toHaveBeenCalledWith({}, user);
  });

  it("saves a change of ranking source in one request", async () => {
    localStorage.setItem("top_ranking_order", "asc");
    const { result } = renderHook(() => useOrderBySelection({ user }));

    act(() => result.current.handleOrderByChange("mojo_rank_order:desc"));
    await waitForPreferenceSaves();

    expect(postPreferences).toHaveBeenCalledTimes(1);
    expect(postPreferences).toHaveBeenCalledWith(
      { top_ranking_order: "", mojo_rank_order: "desc" },
      user,
    );
  });

  it("waits for a favorite save added while a filter save is pending", async () => {
    let finishFilter;
    let finishFavorite;
    const filterRequest = new Promise((resolve) => {
      finishFilter = resolve;
    });
    const favoriteRequest = new Promise((resolve) => {
      finishFavorite = resolve;
    });
    postPreferences
      .mockReturnValueOnce(filterRequest)
      .mockReturnValueOnce(favoriteRequest);

    const filterSave = savePreferences({ genres: "Drama" }, user);
    const onComplete = jest.fn();
    const waiting = waitForPreferenceSaves().then(onComplete);
    const favorite = { add_favorites: ["movies/101"] };
    savePreferences(favorite, user);

    await Promise.resolve();
    expect(postPreferences).toHaveBeenCalledTimes(1);
    finishFilter();
    await filterSave;
    await Promise.resolve();

    expect(postPreferences).toHaveBeenNthCalledWith(2, favorite, user);
    expect(onComplete).not.toHaveBeenCalled();
    finishFavorite();
    await waiting;
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
