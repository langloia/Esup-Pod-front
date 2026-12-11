"use client";

import { useLayoutEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@/src/api/authFetch";
import { getRoutes } from "@/src/api/routes";
import VideoPlayer from "@/src/components/video/player/VideoPlayer";
import { useAuth } from "@/src/context/AuthProvider";
import { useVideo } from "@/src/hooks/useVideos";
import { requestJson } from "@/src/utils/requestJson";

type ResolveTokenResponse = {
  video_slug: string;
  video_title: string;
  expires_at: string | null;
};

type StreamTokenResponse = {
  stream_token: string;
};

export default function VideoEmbedPage() {
  const { token } = useParams<{ token: string }>();
  const { accessToken, refresh } = useAuth();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("video-embed-mode");

    return () => {
      root.classList.remove("video-embed-mode");
    };
  }, []);

  const resolveQuery = useQuery({
    queryKey: ["resolveVideoAccessToken", token],
    queryFn: async () => {
      const response = await fetch(getRoutes().tokens.resolve(token));
      return requestJson<ResolveTokenResponse>(response);
    },
    enabled: Boolean(token),
    retry: false,
  });

  const slug = resolveQuery.data?.video_slug ?? "";

  const videoQuery = useVideo(slug, Boolean(slug), token);

  const streamTokenQuery = useQuery({
    queryKey: ["videoEmbedStreamToken", slug, token],
    queryFn: async () => {
      const response = await authFetch(
        getRoutes().video.createStreamToken(slug),
        {
          method: "POST",
          accessToken,
          onRefresh: refresh,
          headers: { "X-Video-Token": token },
        },
      );

      return requestJson<StreamTokenResponse>(response);
    },
    enabled: Boolean(videoQuery.data),
    retry: false,
  });

  const streamUrl = useMemo(() => {
    if (!videoQuery.data || !streamTokenQuery.data?.stream_token) {
      return "";
    }

    const url = new URL(getRoutes().video.stream(videoQuery.data.slug));
    url.searchParams.set("token", streamTokenQuery.data.stream_token);
    return url.toString();
  }, [videoQuery.data, streamTokenQuery.data]);

  const embedMainProps = {
    "data-video-embed": "true",
    style: {
      width: "100%",
      minHeight: "100vh",
      margin: 0,
      padding: 0,
      backgroundColor: "#000",
    },
  };

  if (resolveQuery.isLoading) {
    return (
      <main
        {...embedMainProps}
        style={{
          ...embedMainProps.style,
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress aria-label="Validation du lien de partage" />
      </main>
    );
  }

  if (resolveQuery.error || !resolveQuery.data) {
    return (
      <main {...embedMainProps}>
        <Alert severity="error">
          Ce lien de partage est invalide, expiré ou révoqué.
        </Alert>
      </main>
    );
  }

  if (videoQuery.isLoading || streamTokenQuery.isLoading) {
    return (
      <div
        {...embedMainProps}
        style={{
          ...embedMainProps.style,
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress aria-label="Préparation de la vidéo" />
      </div>
    );
  }

  if (videoQuery.error || !videoQuery.data) {
    return (
      <div {...embedMainProps}>
        <Alert severity="error">
          Ce lien de partage est invalide, expiré ou associé à une vidéo
          inaccessible.
        </Alert>
      </div>
    );
  }

  if (streamTokenQuery.error || !streamUrl) {
    return (
      <div {...embedMainProps}>
        <Alert severity="error">
          Impossible de préparer la lecture de cette vidéo.
        </Alert>
      </div>
    );
  }

  return (
    <div {...embedMainProps}>
      <VideoPlayer video={videoQuery.data} streamUrl={streamUrl} />
    </div>
  );
}
