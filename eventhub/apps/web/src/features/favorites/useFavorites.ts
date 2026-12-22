import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FavoriteList } from "@eventhub/contracts";
import { favoriteKeys } from "../../api/queryKeys";
import { fetchFavorites, setFavorite } from "../../api/queries";

export function useFavorites() {
  const { data } = useQuery({ queryKey: favoriteKeys.all, queryFn: fetchFavorites });
  return new Set(data?.eventIds ?? []);
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, on }: { eventId: string; on: boolean }) => setFavorite(eventId, on),

    // 1. зірочка змінюється одразу, до відповіді сервера
    onMutate: async ({ eventId, on }) => {
      await queryClient.cancelQueries({ queryKey: favoriteKeys.all });
      const previous = queryClient.getQueryData<FavoriteList>(favoriteKeys.all);
      queryClient.setQueryData<FavoriteList>(favoriteKeys.all, (old) => {
        const ids = new Set(old?.eventIds ?? []);
        if (on) ids.add(eventId);
        else ids.delete(eventId);
        return { eventIds: [...ids] };
      });
      return { previous };
    },

    // 2. сервер відмовив: повертаємо знімок
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(favoriteKeys.all, context.previous);
    },

    // 3. у будь-якому разі звіряємося з сервером
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoriteKeys.all }),
  });
}
