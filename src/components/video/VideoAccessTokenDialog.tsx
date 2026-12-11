"use client";

import { useState, useEffect } from "react";

import { Alert, VariantType } from "@openfun/cunningham-react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import CloseIcon from "@mui/icons-material/Close";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import Divider from "@mui/material/Divider";
import type { Video } from "@/src/types";
import { useVideoAccessTokens } from "@/src/hooks/useVideoAccessTokens";
import { useTranslation } from "@/src/hooks/useTranslation";

const toDateTimeLocalValue = (date: Date) => {
  const timezoneOffset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
};

type Props = {
  video: Video;
  open: boolean;
  onClose: () => void;
};

const escapeHtmlAttribute = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const buildIframeCode = (embedUrl: string, title: string) => {
  const iframeUrl = new URL(embedUrl);
  return `<iframe src="${escapeHtmlAttribute(iframeUrl.toString())}" width="640" height="360" style="padding: 0; margin: 0; border:0" allowfullscreen title="${escapeHtmlAttribute(title)}" ></iframe>`;
};

export default function VideoAccessTokenDialog({
  video,
  open,
  onClose,
}: Props) {
  const [label, setLabel] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isCreateExpanded, setIsCreateExpanded] = useState(false);
  const [copiedAction, setCopiedAction] = useState<string | null>(null);
  const [minExpiresAt, setMinExpiresAt] = useState("");
  const [createSuccessAt, setCreateSuccessAt] = useState<number | null>(null);
  const [deleteSuccessAt, setDeleteSuccessAt] = useState<number | null>(null);

  const {
    tokens,
    isLoading,
    error,
    createToken,
    isCreating,
    createError,
    deleteToken,
    isDeleting,
    deleteError,
  } = useVideoAccessTokens(video.id, open);

  const { t } = useTranslation();
  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await createToken({
        video: video.id,
        label: label.trim() || undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });
      setLabel("");
      setExpiresAt("");
      setIsCreateExpanded(false);
      setCreateSuccessAt(Date.now());
    } catch {}
  };

  const handleCopy = async (tokenId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAction(tokenId);
      window.setTimeout(() => setCopiedAction(null), 2000);
    } catch {
      setCopiedAction(null);
    }
  };
  useEffect(() => {
    if (createSuccessAt === null) return;

    const timeoutId = window.setTimeout(() => {
      setCreateSuccessAt(null);
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [createSuccessAt]);

  useEffect(() => {
    if (deleteSuccessAt === null) return;

    const timeoutId = window.setTimeout(() => {
      setDeleteSuccessAt(null);
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [deleteSuccessAt]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {t("accessToken.manageTokens")}
        <IconButton aria-label="Fermer la fenêtre" onClick={onClose} edge="end">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {createError && (
          <Alert type={VariantType.ERROR} aria-live="assertive">
            {createError}
          </Alert>
        )}
        {error && (
          <Alert type={VariantType.ERROR} aria-live="assertive">
            {error}
          </Alert>
        )}
        {deleteError && (
          <Alert type={VariantType.ERROR} aria-live="assertive">
            {deleteError}
          </Alert>
        )}
        {createSuccessAt !== null && (
          <Alert
            type={VariantType.SUCCESS}
            aria-live="assertive"
            onClose={() => setCreateSuccessAt(null)}
          >
            Le jeton de partage a bien été créé.
          </Alert>
        )}
        {deleteSuccessAt !== null && (
          <Alert
            type={VariantType.SUCCESS}
            aria-live="polite"
            onClose={() => setDeleteSuccessAt(null)}
          >
            {t("accessToken.deleteSuccess")}
          </Alert>
        )}
        <Accordion
          expanded={isCreateExpanded}
          onChange={(_, expanded) => {
            setIsCreateExpanded(expanded);

            if (expanded) {
              setMinExpiresAt(
                toDateTimeLocalValue(new Date(Date.now() + 60_000)),
              );
            }
          }}
          disableGutters
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <AccordionSummary
            sx={{
              fontSize: "1rem",
              backgroundColor:
                "var(--c--contextuals--background--semantic--brand--primary)",
              color:
                "var(--c--contextuals--content--semantic--brand--on-brand)",
              "& .MuiAccordionSummary-content": {
                display: "flex",
                alignItems: "center",
                gap: 1,
              },
            }}
            expandIcon={
              <ExpandMoreIcon
                sx={{
                  color:
                    "var(--c--contextuals--content--semantic--brand--on-brand)",
                }}
              />
            }
          >
            <AddCircleIcon
              sx={{
                color:
                  "var(--c--contextuals--content--semantic--brand--on-brand)",
              }}
            />
            {t("accessToken.createShareLink")}
          </AccordionSummary>
          <AccordionDetails>
            <form
              id="create-video-token-form"
              onSubmit={(event) => void handleCreate(event)}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 20,
                marginTop: 10,
              }}
            >
              <TextField
                label={t("accessToken.tokenLabel")}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                fullWidth
                size="small"
              />
              <TextField
                label={t("accessToken.expiresAt")}
                type="datetime-local"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
                fullWidth
                size="small"
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { min: minExpiresAt },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={isCreating}
                sx={{ alignSelf: "flex-start" }}
              >
                {isCreating ? (
                  <CircularProgress size={20} />
                ) : (
                  t("accessToken.createToken")
                )}
              </Button>
            </form>
          </AccordionDetails>
        </Accordion>

        <div style={{ marginTop: 20 }}>
          <h3>{t("accessToken.existingTokens")} :</h3>

          {isLoading ? (
            <CircularProgress />
          ) : tokens.length === 0 ? (
            <p>{t("accessToken.noTokensAvailable")}</p>
          ) : (
            <ul
              style={{ listStyleType: "none", paddingLeft: 20, marginTop: 20 }}
            >
              {tokens.map((token) => (
                <li key={token.id} style={{ marginBottom: 20 }}>
                  <strong>
                    {token.label || t("accessToken.tokenWithoutLabel")}
                  </strong>
                  <div style={{ color: "var(--c--globals--colors--gray-600)" }}>
                    {token.is_valid ? "Valide" : "Inactif ou expiré"}
                    {token.expires_at &&
                      ` · Expire le ${new Date(token.expires_at).toLocaleString()}`}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      marginTop: 8,
                    }}
                  >
                    <TextField
                      label={t("videoPage.shareLink")}
                      value={token.token_url}
                      fullWidth
                      size="small"
                      slotProps={{ input: { readOnly: true } }}
                      sx={{ mt: 1 }}
                    />

                    <TextField
                      label={t("videoPage.iframeCode")}
                      value={buildIframeCode(token.embed_url, video.title)}
                      fullWidth
                      size="small"
                      multiline
                      minRows={3}
                      slotProps={{ input: { readOnly: true } }}
                      sx={{ mt: 1, "& textarea": { fontFamily: "monospace" } }}
                    />
                    {token.is_active && token.is_valid && (
                      <>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            void handleCopy(`link:${token.id}`, token.token_url)
                          }
                        >
                          {copiedAction === `link:${token.id}`
                            ? t("videoPage.linkCopied")
                            : t("videoPage.copyLink")}
                        </Button>

                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            void handleCopy(
                              `iframe:${token.id}`,
                              buildIframeCode(token.embed_url, video.title),
                            )
                          }
                        >
                          {copiedAction === `iframe:${token.id}`
                            ? t("videoPage.iframeCopied")
                            : t("videoPage.copyIframe")}
                        </Button>
                      </>
                    )}

                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      disabled={isDeleting}
                      onClick={() => {
                        const confirmed = window.confirm(
                          t("accessToken.deleteConfirm"),
                        );

                        if (confirmed) {
                          void deleteToken(token.id)
                            .then(() => setDeleteSuccessAt(Date.now()))
                            .catch(() => {});
                        }
                      }}
                    >
                      {t("accessToken.deleteToken")}
                    </Button>
                  </div>
                  <Divider style={{ marginTop: 20 }} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Fermer</Button>
      </DialogActions>
    </Dialog>
  );
}
