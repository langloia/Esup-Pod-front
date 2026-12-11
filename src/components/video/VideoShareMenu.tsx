"use client";

import { useState, useSyncExternalStore, type MouseEvent } from "react";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import CloseIcon from "@mui/icons-material/Close";
import VideoAccessTokenDialog from "@/src/components/video/VideoAccessTokenDialog";
import ShareIcon from "@mui/icons-material/Share";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import type { Video } from "@/src/types";
import { useTranslation } from "@/src/hooks/useTranslation";
import { buildIframeCode } from "@/src/utils/helper";

type Props = {
  video: Video;
  className?: string;
  canManageTokens?: boolean;
};

export default function VideoShareMenu({
  video,
  className,
  canManageTokens = false,
}: Props) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [copiedAction, setCopiedAction] = useState<"link" | "iframe" | null>(
    null,
  );
  const [isTokenDialogOpen, setIsTokenDialogOpen] = useState(false);
  const { t } = useTranslation();
  const isPublic = video.status === "PU";

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );

  const getVideoUrl = (origin: string) =>
    new URL(`/video/${encodeURIComponent(video.slug)}/`, origin);

  const publicShareUrl = origin ? getVideoUrl(origin).toString() : "";
  const publicIframeUrl = publicShareUrl ? new URL(publicShareUrl) : null;

  publicIframeUrl?.searchParams.set("is_iframe", "true");
  const publicIframeCode = publicIframeUrl
    ? buildIframeCode(publicIframeUrl.toString(), video.title)
    : "";

  const open = Boolean(anchorEl);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(e.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleCopy = async (action: "link" | "iframe", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedAction(action);
      window.setTimeout(() => setCopiedAction(null), 2000);
    } catch {
      setCopiedAction(null);
    }
  };

  if (!isPublic && !canManageTokens) return null;

  return (
    <>
      <button className={className} onClick={handleClick} type="button">
        <ShareIcon fontSize="small" /> {t("videoPage.share")}
      </button>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        slotProps={{
          paper: {
            sx: {
              borderRadius: "8px",
              width: "min(560px, calc(100vw - 32px))",
              maxWidth: "calc(100vw - 32px)",
              p: 1,
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            px: 1,
            alignItems: "center",
            paddingBottom: 3,
          }}
        >
          <h3>{t("videoPage.shareVideo")}</h3>
          <IconButton
            size="small"
            aria-label={t("videoPage.closeShareMenu")}
            onClick={handleClose}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {isPublic ? (
          <Box sx={{ display: "grid", gap: 2, p: 1 }}>
            <Box>
              <TextField
                label={t("videoPage.shareLink")}
                value={publicShareUrl}
                fullWidth
                size="small"
                slotProps={{ input: { readOnly: true } }}
              />
              <Button
                size="small"
                startIcon={<ContentCopyIcon fontSize="small" />}
                disabled={!publicShareUrl}
                onClick={() => void handleCopy("link", publicShareUrl)}
                sx={{ mt: 1 }}
              >
                {copiedAction === "link"
                  ? t("videoPage.linkCopied")
                  : t("videoPage.copyLink")}
              </Button>
            </Box>

            <Box>
              <TextField
                label={t("videoPage.iframeCode")}
                value={publicIframeCode}
                fullWidth
                size="small"
                multiline
                minRows={3}
                slotProps={{ input: { readOnly: true } }}
                sx={{ "& textarea": { fontFamily: "monospace" } }}
              />
              <Button
                size="small"
                startIcon={<ContentCopyIcon fontSize="small" />}
                disabled={!publicIframeCode}
                onClick={() => void handleCopy("iframe", publicIframeCode)}
                sx={{ mt: 1 }}
              >
                {copiedAction === "iframe"
                  ? t("videoPage.iframeCopied")
                  : t("videoPage.copyIframe")}
              </Button>
            </Box>
          </Box>
        ) : (
          <MenuItem
            onClick={() => {
              handleClose();
              setIsTokenDialogOpen(true);
            }}
          >
            <ListItemIcon>
              <VpnKeyIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t("accessToken.manageTokens")}</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <VideoAccessTokenDialog
        video={video}
        open={isTokenDialogOpen}
        onClose={() => setIsTokenDialogOpen(false)}
      />
    </>
  );
}
