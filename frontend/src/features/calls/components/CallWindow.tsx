import { useCallback, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Lock, Volume2, X } from "lucide-react";
import { usePlayerSession } from "../../session/session.store";
import { cn } from "../../../shared/lib/cn";
import { useMediaRoom } from "../media-context";
import { CallControls } from "./CallControls";
import { LocalVideo } from "./LocalVideo";
import { RemoteVideo } from "./RemoteVideo";

export function CallWindow() {
  const media = useMediaRoom();
  const session = usePlayerSession();
  const [userCollapsed, setUserCollapsed] = useState<boolean | null>(null);
  const [blockedPeers, setBlockedPeers] = useState<Set<number>>(
    () => new Set(),
  );
  const [playNonce, setPlayNonce] = useState(0);

  const peerList = useMemo(
    () =>
      Object.values(media.peers).sort(
        (first, second) => first.playerId - second.playerId,
      ),
    [media.peers],
  );
  const localActive = media.active.mic || media.active.cam;
  const remoteActive = peerList.length > 0;
  const hasAnyMedia = localActive || remoteActive;
  const autoExpanded = media.allowed && hasAnyMedia;
  const collapsed = !media.allowed ? true : (userCollapsed ?? !autoExpanded);
  const audioBlocked = peerList.some(
    (peer) => peer.stream !== null && blockedPeers.has(peer.playerId),
  );

  const handleBlockedChange = useCallback(
    (playerId: number, blocked: boolean) => {
      setBlockedPeers((current) => {
        const next = new Set(current);

        if (blocked) {
          next.add(playerId);
        } else {
          next.delete(playerId);
        }

        if (
          next.size === current.size &&
          [...next].every((id) => current.has(id))
        ) {
          return current;
        }

        return next;
      });
    },
    [],
  );

  const handleEnableAudio = useCallback(() => {
    setPlayNonce((current) => current + 1);
  }, []);

  const status = describeStatus({
    allowed: media.allowed,
    lockReason: media.lockReason,
    signalingStatus: media.signalingStatus,
    mediaState: media.mediaState,
    localActive,
    peerStates: peerList.map((peer) => peer.connectionState),
  });

  const peerCount = peerList.length;
  const statusDotClass =
    !media.allowed || (!localActive && peerCount === 0)
      ? "bg-muted"
      : status.tone === "success"
        ? "bg-success"
        : status.tone === "danger"
          ? "bg-danger"
          : "bg-accent animate-pulse-soft";

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
        aria-atomic="false"
      >
        {media.notices.map((notice) => (
          <div
            key={notice.id}
            className="card animate-fade-up max-w-sm border border-line px-4 py-2 text-xs font-bold text-ink shadow-lg"
          >
            {notice.message}
          </div>
        ))}
      </div>

      <section
        className={cn(
          "card fixed bottom-3 right-3 z-40 border border-line/70 shadow-xl sm:bottom-5 sm:right-5",
          collapsed
            ? "w-auto max-w-[calc(100vw-1.5rem)] p-1.5"
            : "w-[min(92vw,360px)] p-3",
        )}
        aria-label="Panel kamera dan mikrofon"
      >
        <div className="flex items-center gap-2">
          <span
            className={cn("size-2 shrink-0 rounded-full", statusDotClass)}
            aria-hidden="true"
          />
          <p
            className="min-w-0 flex-1 truncate text-xs font-bold text-ink"
            title={status.label}
          >
            {status.label}
          </p>

          {collapsed && (
            <CallControls
              variant="compact"
              active={media.active}
              desired={media.desired}
              disabled={!media.allowed}
              requesting={media.mediaState === "requesting"}
              lockReason={media.lockReason}
              onToggleMic={media.toggleMic}
              onToggleCam={media.toggleCam}
              onStop={media.stopAll}
            />
          )}

          <button
            type="button"
            className="btn btn-secondary btn-icon size-8 shrink-0"
            onClick={() => setUserCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            aria-label={
              collapsed
                ? "Buka panel kamera & mic"
                : "Kecilkan panel kamera & mic"
            }
            title={collapsed ? "Buka panel kamera & mic" : "Kecilkan panel"}
          >
            {collapsed ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </button>
        </div>

        <div
          className={cn(
            collapsed
              ? "pointer-events-none fixed left-0 top-0 size-px overflow-hidden opacity-0"
              : "mt-3 grid max-h-[44vh] grid-cols-2 gap-2 overflow-y-auto scrollbar-thin pr-0.5",
          )}
        >
          {localActive && session.nickname && (
            <LocalVideo
              stream={media.localStream}
              videoEnabled={media.active.cam}
              micEnabled={media.active.mic}
              nickname={session.nickname}
              avatar={session.avatar}
            />
          )}
          {peerList.map((peer) => (
            <RemoteVideo
              key={peer.playerId}
              peer={peer}
              playNonce={playNonce}
              onBlockedChange={handleBlockedChange}
            />
          ))}
        </div>

        <div className={cn(collapsed && "hidden")}>
          {!media.allowed && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs font-medium leading-relaxed text-muted">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-accent" />
              <span>
                {media.lockReason ?? "Kamera & mic sedang tidak tersedia."}
              </span>
            </div>
          )}

          {media.allowed && !hasAnyMedia && (
            <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-3 text-center text-xs font-medium leading-relaxed text-muted">
              Nyalakan mic atau kamera untuk ngobrol bareng pemain lain di room
              ini.
            </p>
          )}

          {audioBlocked && (
            <button
              type="button"
              className="btn btn-primary btn-sm mt-2 w-full"
              onClick={handleEnableAudio}
            >
              <Volume2 className="size-3.5" />
              Aktifkan suara pemain lain
            </button>
          )}

          {media.error && (
            <div className="mt-2 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
              <p className="min-w-0 flex-1 leading-relaxed">{media.error}</p>
              <button
                type="button"
                className="btn btn-ghost btn-icon size-6 shrink-0 text-danger hover:bg-danger/10"
                onClick={media.dismissError}
                aria-label="Tutup pesan kesalahan"
              >
                <X className="size-3" />
              </button>
            </div>
          )}

          <div className="mt-3">
            <CallControls
              active={media.active}
              desired={media.desired}
              disabled={!media.allowed}
              requesting={media.mediaState === "requesting"}
              lockReason={media.lockReason}
              onToggleMic={media.toggleMic}
              onToggleCam={media.toggleCam}
              onStop={media.stopAll}
            />
          </div>
        </div>
      </section>
    </>
  );
}

interface StatusInput {
  allowed: boolean;
  lockReason: string | null;
  signalingStatus:
    "idle" | "connecting" | "connected" | "disconnected" | "error";
  mediaState: "off" | "requesting" | "on" | "error";
  localActive: boolean;
  peerStates: string[];
}

function describeStatus({
  allowed,
  lockReason,
  signalingStatus,
  mediaState,
  localActive,
  peerStates,
}: StatusInput): {
  label: string;
  tone: "muted" | "accent" | "success" | "danger";
} {
  if (!allowed) {
    return { label: lockReason ?? "Kamera & mic terkunci di fase ini", tone: "muted" };
  }

  if (mediaState === "requesting") {
    return { label: "Meminta izin kamera/mic…", tone: "accent" };
  }

  if (signalingStatus === "connecting") {
    return { label: "Menyambungkan sinyal…", tone: "accent" };
  }

  if (signalingStatus === "disconnected" || signalingStatus === "error") {
    return { label: "Sinyal terputus — mencoba lagi…", tone: "danger" };
  }

  if (peerStates.length === 0) {
    return localActive
      ? { label: "Menunggu pemain lain…", tone: "accent" }
      : { label: "Media mati", tone: "muted" };
  }

  if (!localActive) {
    return {
      label: `${peerStates.length} pemain aktif di room`,
      tone: "accent",
    };
  }

  if (peerStates.some((state) => state === "failed")) {
    return { label: "Sebagian koneksi gagal", tone: "danger" };
  }

  if (peerStates.every((state) => state === "connected")) {
    return { label: "Terhubung", tone: "success" };
  }

  return { label: "Menghubungkan…", tone: "accent" };
}
