const resolveParameter = (savedValue, queryValue) =>
  queryValue === undefined ? savedValue : queryValue;

const addParameter = (savedValue, queryValue, paramName) => {
  const value = resolveParameter(savedValue, queryValue);
  return value ? `${paramName}=${value}&` : "";
};

const normalizeFilterValue = (value, paramName) =>
  String(value || "")
    .split(",")
    .map((entry) => {
      const trimmed = entry.trim();
      return paramName === "genres" && trimmed === "allgenres"
        ? "all"
        : trimmed;
    })
    .filter(Boolean)
    .join(",");

const handleEncodedFilters = (savedValue, queryValue, paramName) => {
  const value =
    normalizeFilterValue(resolveParameter(savedValue, queryValue), paramName) ||
    "all";
  return `${paramName}=${
    paramName === "ratings_filters" ? value : encodeURIComponent(value)
  }&`;
};

export const getParameters = (
  genres_query,
  genres,
  is_active_query,
  is_active,
  item_type_query,
  item_type,
  minimum_ratings_query,
  minimum_ratings,
  must_see_query,
  must_see,
  platforms_query,
  platforms,
  popularity_filters_query,
  popularity_filters,
  top_ranking_order_query,
  top_ranking_order,
  mojo_rank_order_query,
  mojo_rank_order,
  release_date_query,
  release_date,
  runtime_query,
  runtime,
  seasons_number_query,
  seasons_number,
  status_query,
  status,
  api_key_query,
  api_key,
  append_to_response_query,
  append_to_response,
  ratings_filters_query,
  ratings_filters,
  directors_query,
  directors,
  production_companies_query,
  production_companies,
  sort_by_query,
  order_query,
) => {
  let parameters = "?";

  parameters += addParameter(is_active, is_active_query, "is_active");

  parameters += addParameter(item_type, item_type_query, "item_type");

  parameters += addParameter(
    minimum_ratings,
    minimum_ratings_query,
    "minimum_ratings",
  );

  parameters += addParameter(must_see, must_see_query, "must_see");

  parameters += addParameter(
    popularity_filters,
    popularity_filters_query,
    "popularity_filters",
  );

  const hasRankingQuery =
    top_ranking_order_query !== undefined ||
    mojo_rank_order_query !== undefined;
  const topRankingOrder = hasRankingQuery
    ? top_ranking_order_query
    : top_ranking_order;
  const mojoRankOrder = hasRankingQuery
    ? mojo_rank_order_query
    : mojo_rank_order;

  const sortBy =
    sort_by_query ||
    (topRankingOrder ? "top_ranking" : mojoRankOrder ? "mojo_rank" : undefined);
  const order =
    order_query || (!sort_by_query && (topRankingOrder || mojoRankOrder));

  parameters += addParameter(sortBy, undefined, "sort_by");
  parameters += addParameter(order, undefined, "order");

  parameters += addParameter(release_date, release_date_query, "release_date");

  parameters += addParameter(runtime, runtime_query, "runtime");

  parameters += addParameter(
    seasons_number,
    seasons_number_query,
    "seasons_number",
  );

  parameters += addParameter(status, status_query, "status");

  parameters += addParameter(api_key, api_key_query, "api_key");

  parameters += addParameter(
    append_to_response,
    append_to_response_query,
    "append_to_response",
  );

  parameters += handleEncodedFilters(genres, genres_query, "genres");

  parameters += handleEncodedFilters(platforms, platforms_query, "platforms");

  parameters += handleEncodedFilters(
    ratings_filters,
    ratings_filters_query,
    "ratings_filters",
  );

  parameters += handleEncodedFilters(directors, directors_query, "directors");

  parameters += handleEncodedFilters(
    production_companies,
    production_companies_query,
    "production_companies",
  );

  parameters = parameters.replace(/&$/, "");

  return parameters;
};
