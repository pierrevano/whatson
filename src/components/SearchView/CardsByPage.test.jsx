import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import CardsByPage from "./CardsByPage";
import config from "../../config";
import tmdbSearchResponse from "./__fixtures__/tmdbSearchResponse.json";
import useFetchWithStatusCode from "utils/useFetchWithStatusCode";
import whatsonApiImdbResponse from "./__fixtures__/whatsonApiImdbResponse.json";

const mockStoredFilters = {};

jest.mock("../../config", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual("../../config").default,
    api: "test-tmdb-key",
  },
}));

jest.mock("query-string", () => ({
  __esModule: true,
  default: {
    parse: jest.fn(() => ({})),
  },
}));

jest.mock("griding", () => ({
  Cell: ({ children }) => <div>{children}</div>,
}));

jest.mock("react-intersection-observer", () => ({
  useInView: () => [jest.fn(), false],
}));

jest.mock("components/Card", () => () => <div>Card</div>);

jest.mock("components/InfoScreen", () => ({ title, description }) => (
  <div>
    <div>{title}</div>
    <div>{description}</div>
  </div>
));

jest.mock("utils/useStorageString", () => ({
  useStorageString: (key, initialValue = "") => [
    mockStoredFilters[key] ?? initialValue,
    jest.fn(),
  ],
}));

jest.mock("utils/useFetchWithStatusCode", () => jest.fn());

describe("CardsByPage", () => {
  const originalRandom = Math.random;
  const defaultMainViewParams = {
    append_to_response: "mojo",
    directors: "all",
    genres: "all",
    is_active: "true,false",
    item_type: "movie,tvshow",
    page: "1",
    platforms: "all",
    production_companies: "all",
    ratings_filters: "all",
    release_date: "everything",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    Object.keys(mockStoredFilters).forEach(
      (key) => delete mockStoredFilters[key],
    );
    Math.random = jest.fn(() => 0);
  });

  afterEach(() => {
    Math.random = originalRandom;
  });

  it("normalizes an IMDb ID and renders one result", () => {
    useFetchWithStatusCode.mockReturnValue({
      data: whatsonApiImdbResponse,
      error: null,
      isLoading: false,
    });

    render(
      <CardsByPage
        search="TT0903747"
        page={1}
        setPage={jest.fn()}
        isLastPage={true}
        kindURL="search"
      />,
    );

    expect(useFetchWithStatusCode).toHaveBeenCalledWith(
      `${config.base_render_api}/?imdbId=tt0903747&item_type=movie,tvshow&append_to_response=mojo&page=1`,
    );
    expect(screen.getAllByText("Card")).toHaveLength(1);
  });

  it("calls the TMDB API for a regular search term and renders multiple results", () => {
    useFetchWithStatusCode.mockReturnValue({
      data: tmdbSearchResponse,
      error: null,
      isLoading: false,
    });

    render(
      <CardsByPage
        search="breaking bad"
        page={1}
        setPage={jest.fn()}
        isLastPage={true}
        kindURL="search"
      />,
    );

    expect(useFetchWithStatusCode).toHaveBeenCalledWith(
      expect.stringContaining("api.themoviedb.org"),
    );
    expect(screen.getAllByText("Card")).toHaveLength(3);
  });

  it("does not use the What's on? API for an IMDb ID on the main view", () => {
    useFetchWithStatusCode.mockReturnValue({
      data: null,
      error: null,
      isLoading: true,
    });

    render(
      <CardsByPage
        search="tt0903747"
        page={1}
        setPage={jest.fn()}
        isLastPage={true}
        kindURL="multi"
      />,
    );

    expect(useFetchWithStatusCode).not.toHaveBeenCalledWith(
      `${config.base_render_api}/?imdbId=tt0903747&item_type=movie,tvshow&append_to_response=mojo&page=1`,
    );
  });

  it("builds the main view request with supported query parameters", () => {
    useFetchWithStatusCode.mockReturnValue({
      data: null,
      error: null,
      isLoading: true,
    });

    render(
      <CardsByPage
        search=""
        page={1}
        setPage={jest.fn()}
        isLastPage={true}
        kindURL="multi"
      />,
    );

    const requestUrl = new URL(useFetchWithStatusCode.mock.calls[0][0]);
    requestUrl.searchParams.delete("api_key");
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual(
      defaultMainViewParams,
    );
  });

  it.each([
    ["all genres with selected platforms", "all", "Netflix,Disney+", "all"],
    ["selected genres with all platforms", "Drama,Crime", "all", "Drama,Crime"],
    [
      "selected genres and platforms",
      "Drama,Crime",
      "Netflix,Disney+",
      "Drama,Crime",
    ],
    ["legacy allgenres with selected platforms", "allgenres", "Netflix", "all"],
  ])(
    "builds the main view request for %s",
    (_name, genres, platforms, expectedGenres) => {
      mockStoredFilters.genres = genres;
      mockStoredFilters.platforms = platforms;
      useFetchWithStatusCode.mockReturnValue({
        data: null,
        error: null,
        isLoading: true,
      });

      render(
        <CardsByPage
          search=""
          page={1}
          setPage={jest.fn()}
          isLastPage={true}
          kindURL="multi"
        />,
      );

      const requestUrl = new URL(useFetchWithStatusCode.mock.calls[0][0]);
      requestUrl.searchParams.delete("api_key");
      expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
        ...defaultMainViewParams,
        genres: expectedGenres,
        platforms,
      });
    },
  );

  it("shows the error message on the first page when filters return 404 without a search term", () => {
    useFetchWithStatusCode.mockReturnValue({
      data: null,
      error: new Error("Network response was not ok"),
      isLoading: false,
    });

    render(
      <CardsByPage
        search=""
        page={1}
        setPage={jest.fn()}
        isLastPage={true}
        kindURL="multi"
      />,
    );

    expect(screen.getByText("I’m sorry Dave.")).toBeInTheDocument();
    expect(screen.getByText("I’m afraid I can’t do that.")).toBeInTheDocument();
  });
});
