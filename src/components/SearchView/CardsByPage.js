import Card from "components/Card";
import { Cell } from "griding";
import config from "../../config";
import { Fragment, useEffect, useState } from "react";
import { getKindByURL } from "utils/kind";
import { getParameters } from "utils/getParameters";
import { getWhatsonApiUrl } from "utils/getWhatsonApiUrl";
import InfoScreen from "components/InfoScreen";
import useFetchWithStatusCode from "utils/useFetchWithStatusCode";
import { useInView } from "react-intersection-observer";
import { useStorageString } from "utils/useStorageString";

const isImdbId = (value) => /^tt\d+$/i.test(value?.trim());

const getDataURL = (
  query,
  directors,
  genres,
  is_active,
  item_type,
  kindURL,
  minimum_ratings,
  must_see,
  page,
  platforms,
  popularity_filters,
  top_ranking_order,
  mojo_rank_order,
  ratings_filters,
  release_date,
  production_companies,
  runtime,
  search,
  seasons_number,
  status,
) => {
  if (kindURL === "search" && isImdbId(search)) {
    return getWhatsonApiUrl(
      `${config.base_render_api}/?imdbId=${search.trim().toLowerCase()}&item_type=movie,tvshow&append_to_response=mojo&page=${page}`,
    );
  }

  const parameters = getParameters(
    query.genres,
    genres,
    query.is_active,
    is_active,
    query.item_type,
    item_type,
    query.minimum_ratings,
    minimum_ratings,
    query.must_see,
    must_see,
    query.platforms,
    platforms,
    query.popularity_filters,
    popularity_filters,
    query.top_ranking_order,
    top_ranking_order,
    query.mojo_rank_order,
    mojo_rank_order,
    query.release_date,
    release_date,
    query.runtime,
    runtime,
    query.seasons_number,
    seasons_number,
    query.status,
    status,
    undefined,
    undefined,
    undefined,
    "mojo",
    query.ratings_filters,
    ratings_filters,
    query.directors,
    directors,
    query.production_companies,
    production_companies,
    query.sort_by,
    query.order,
  );

  if (
    kindURL === "movies" ||
    kindURL === "people" ||
    kindURL === "search" ||
    kindURL === "tvshows"
  ) {
    return `${config.base}/search/${getKindByURL(kindURL)}?api_key=${config.api}&query=${search}&page=${page}`;
  }

  return getWhatsonApiUrl(
    `${config.base_render_api}/${parameters}&page=${page}`,
  );
};

const InfiniteScroll = ({ page, setPage }) => {
  useEffect(() => setPage(page + 1), [setPage, page]);
  return null;
};

/**
 * Renders a list of cards based on the search query and page number.
 * @param {Object} props - The props object.
 * @param {string} props.search - The search query.
 * @param {number} props.page - The current page number.
 * @param {function} props.setPage - The function to set the current page number.
 * @param {boolean} props.isLastPage - A boolean indicating if the current page is the last page.
 * @param {string} props.kindURL - The kind of URL to fetch data from.
 * @param {Object} [props.query] - The current page's query parameters.
 * @returns The list of cards to be rendered.
 */
const CardsByPage = ({
  search,
  page,
  setPage,
  isLastPage,
  kindURL,
  query = {},
}) => {
  const [directors_value] = useStorageString("directors", "");
  const [genres_value] = useStorageString("genres", "");
  const [is_active] = useStorageString("is_active", config.is_active);
  const [item_type] = useStorageString("item_type", config.item_type);
  const [minimum_ratings_value] = useStorageString("minimum_ratings", "");
  const [must_see_value] = useStorageString("must_see", "");
  const [platforms_value] = useStorageString("platforms", "");
  const [popularity_filters] = useStorageString("popularity_filters", "");
  const [top_ranking_order] = useStorageString("top_ranking_order", "");
  const [mojo_rank_order] = useStorageString("mojo_rank_order", "");
  const [ratings_filters] = useStorageString("ratings_filters", "");
  const [release_date] = useStorageString("release_date", config.release_date);
  const [production_companies_value] = useStorageString(
    "production_companies",
    "",
  );
  const [runtime_value] = useStorageString("runtime", "");
  const [seasons_number] = useStorageString("seasons_number", "");
  const [status_value] = useStorageString("status", "");

  const fetchUrl = getDataURL(
    query,
    directors_value,
    genres_value,
    is_active,
    item_type,
    kindURL,
    minimum_ratings_value,
    must_see_value,
    page,
    platforms_value,
    popularity_filters,
    top_ranking_order,
    mojo_rank_order,
    ratings_filters,
    release_date,
    production_companies_value,
    runtime_value,
    search,
    seasons_number,
    status_value,
  );

  const isKindURLDefined =
    kindURL === "movies" ||
    kindURL === "people" ||
    kindURL === "search" ||
    kindURL === "tvshows";

  const { data, error, isLoading: loading } = useFetchWithStatusCode(fetchUrl);

  const [ref, inView] = useInView();

  const getItemType = (item_type) => {
    if (item_type === "tvshow") return "tvshows";
    if (item_type === "movie") return "movies";
    return "movies";
  };

  const errorMessage = [
    { title: "I’m sorry Dave.", description: "I’m afraid I can’t do that." },
    { title: "Into exile I must go.", description: "Failed I have." },
    {
      title: "Well, if I've made a mistake,",
      description: "I'm sorry and I hope you'll forgive me.",
    },
  ];

  const getRandomError = (array) => {
    return array[Math.floor(Math.random() * array.length)];
  };

  const [randomData] = useState(() => getRandomError(errorMessage));

  if (error && page === 1) {
    return (
      <Cell xs={12}>
        <InfoScreen
          emoji="❌"
          title={randomData.title}
          description={randomData.description}
        />
      </Cell>
    );
  }

  if (loading) {
    return (
      <Fragment>
        {Array(20)
          .fill(0)
          .map((_x, i) => (
            <Cell key={i} xs={6} sm={4} md={3} xg={2}>
              <Card key={i} loading />
            </Cell>
          ))}
      </Fragment>
    );
  }

  if (
    data &&
    !data?.results?.length &&
    search !== "" &&
    kindURL === "search" &&
    page === 1
  ) {
    return (
      <Cell xs={12}>
        <InfoScreen
          emoji="😕"
          title={`No results found for ${search}`}
          description="let’s try another one"
        />
      </Cell>
    );
  }

  if (!data?.results?.length) {
    return null;
  }

  const toPopularityScore = (value) => {
    if (typeof value === "number") {
      return Number.isFinite(value) ? value : -Infinity;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : -Infinity;
  };

  const sortedResults = [...data.results].sort(
    (first, second) =>
      toPopularityScore(second?.popularity) -
      toPopularityScore(first?.popularity),
  );

  const totalPages = data?.total_pages;
  return (
    <Fragment>
      {sortedResults.map((entry) => (
        <Cell key={entry.id} xs={6} sm={4} md={3} xg={2}>
          <Card
            kindURL={
              (kindURL === "search" && isImdbId(search)) || !isKindURLDefined
                ? getItemType(entry.item_type)
                : kindURL
            }
            {...entry}
          />
        </Cell>
      ))}
      {isLastPage && totalPages && totalPages > page && (
        <Cell xs={6} sm={4} md={3} xg={2}>
          <Card onClick={() => setPage(page + 1)} loadMore />
          {page > 1 && (
            <div ref={ref}>
              {inView && <InfiniteScroll page={page} setPage={setPage} />}
            </div>
          )}
        </Cell>
      )}
    </Fragment>
  );
};

export default CardsByPage;
