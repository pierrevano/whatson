import { useCallback, useState } from "react";
import { saveStoredPreferences } from "utils/preferences";

export const ORDER_BY_OPTIONS = [
  {
    label: "IMDb top ranking (high \u2192 low)",
    value: "top_ranking_order:asc",
  },
  {
    label: "IMDb top ranking (low \u2192 high)",
    value: "top_ranking_order:desc",
  },
  { label: "Mojo rank (high \u2192 low)", value: "mojo_rank_order:asc" },
  { label: "Mojo rank (low \u2192 high)", value: "mojo_rank_order:desc" },
];

export const useOrderBySelection = ({ markAsChanged, user }) => {
  const [currentOrderBySelection, setCurrentOrderBySelection] = useState(() => {
    const topRankingOrder = localStorage.getItem("top_ranking_order");
    if (topRankingOrder) {
      return `top_ranking_order:${topRankingOrder}`;
    }

    const mojoRankOrder = localStorage.getItem("mojo_rank_order");
    return mojoRankOrder ? `mojo_rank_order:${mojoRankOrder}` : null;
  });

  const handleOrderByChange = useCallback(
    (nextValue) => {
      const selection = nextValue || null;
      if (currentOrderBySelection === selection) {
        return;
      }

      const [param, order] = (selection ?? "").split(":");

      const ranking = {
        top_ranking_order: param === "top_ranking_order" ? order : "",
        mojo_rank_order: param === "mojo_rank_order" ? order : "",
      };
      saveStoredPreferences(ranking, user);
      setCurrentOrderBySelection(selection);
      markAsChanged?.();
    },
    [currentOrderBySelection, markAsChanged, user],
  );

  return {
    orderByOptions: ORDER_BY_OPTIONS,
    currentOrderBySelection,
    handleOrderByChange,
  };
};

export default useOrderBySelection;
