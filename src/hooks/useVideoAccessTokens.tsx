"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "@/src/api/authFetch";
import { fetchAllPages } from "@/src/api/fetchAllPages";
import { getRoutes } from "@/src/api/routes";
import { useAuth } from "@/src/context/AuthProvider";
import type { VideoAccessToken } from "@/src/types";
import { requestJson } from "@/src/utils/requestJson";

export type CreateVideoAccessTokenPayload = {
  video: number;
  label?: string;
  expires_at?: string | null;
};

const videoAccessTokensQueryKey = ["videoAccessTokens"];

export function useVideoAccessTokens(videoId: number, enabled = true) {
  const { accessToken, refresh } = useAuth();
  const queryClient = useQueryClient();

  const tokensQuery = useQuery({
    queryKey: [...videoAccessTokensQueryKey, videoId],
    queryFn: () =>
      fetchAllPages<VideoAccessToken>(getRoutes().tokens.list(videoId), {
        accessToken,
        onRefresh: refresh,
      }),
    enabled: enabled && videoId > 0 && Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: async (payload: CreateVideoAccessTokenPayload) => {
      const response = await authFetch(getRoutes().tokens.create, {
        accessToken,
        onRefresh: refresh,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      return requestJson<VideoAccessToken>(response);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: videoAccessTokensQueryKey }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (tokenId: number | string) => {
      const response = await authFetch(getRoutes().tokens.delete(tokenId), {
        accessToken,
        onRefresh: refresh,
        method: "DELETE",
      });

      if (!response.ok) {
        await requestJson<unknown>(response);
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: videoAccessTokensQueryKey }),
  });

  return {
    tokens: tokensQuery.data ?? [],
    isLoading: tokensQuery.isLoading,
    error: tokensQuery.error?.message ?? null,
    createToken: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error?.message ?? null,
    deleteToken: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    deleteError: deleteMutation.error?.message ?? null,
  };
}
