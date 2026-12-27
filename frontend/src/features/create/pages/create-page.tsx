import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowBigUpDashIcon, Check, Dices, Users } from "lucide-react";
import { SiteHeader } from "../../../shared/components/site-header";
import { Avatar } from "../../../shared/components/avatar";
import { AvatarPicker } from "../../../shared/components/avatar-picker";
import { PlayerBackgroundPicker } from "../../../shared/components/player-background-picker";
import { playerBackgrounds } from "../../../shared/lib/player-backgrounds";
import { DoodleStar } from "../../../shared/components/doodles";
import { ErrorNotice } from "../../../shared/components/error-notice";
import { usePageTitle } from "../../../shared/hooks/use-page-title";
import { getApiErrorMessage } from "../../../shared/api/http";
import { randomAvatar, randomNickname } from "../../../shared/lib/avatar";
import { cn } from "../../../shared/lib/cn";
import { createRoom } from "../../rooms/api/rooms.api";
import { rememberPlayerSession } from "../../session/session.service";
import { usePlayerSession } from "../../session/session.store";
import { OptionChip } from "../components/option-chip";
import { Stepper } from "../components/stepper";
import { StarIcon } from "../../../shared/components/star-icon";
import { PencilLineIcon } from "../../../shared/components/pencil-icon";
import { playSound } from "../../../shared/audio/audio.service";
import { getAccount } from "../../account/account.api";

type PresetId = "cepat" | "santai" | "custom";

interface RoomConfig {
  maxPlayers: number;
  rounds: number;
  drawTime: number;
  judgeTime: number;
}

const presets: Record<Exclude<PresetId, "custom">, RoomConfig> = {
  cepat: { maxPlayers: 8, rounds: 2, drawTime: 60, judgeTime: 30 },
  santai: { maxPlayers: 8, rounds: 3, drawTime: 120, judgeTime: 45 },
};

const presetDetails: Array<{
  id: Exclude<PresetId, "custom">;
  label: string;
  hint: string;
}> = [
  { id: "cepat", label: "Cepat", hint: "2 ronde · 60/30 dtk" },
  { id: "santai", label: "Santai", hint: "3 ronde · 120/45 dtk" },
];

const drawTimeOptions = [30, 60, 90, 120, 180];
const judgeTimeOptions = [15, 30, 45, 60, 90];

interface RematchConfig {
  maxPlayers: number;
  rounds: number;
  drawTime: number;
  judgeTime: number;
}

interface CreateLocationState {
  rematch?: RematchConfig;
}

function clampInteger(
  value: number,
  min: number,
  max: number,
  fallback: number,
): number {
  const rounded = Number.isFinite(value) ? Math.round(value) : fallback;

  return Math.min(max, Math.max(min, rounded));
}

function resolveInitialConfig(rematch?: RematchConfig): {
  preset: PresetId;
  config: RoomConfig;
} {
  if (!rematch) {
    return { preset: "cepat", config: presets.cepat };
  }

  const config: RoomConfig = {
    maxPlayers: clampInteger(
      rematch.maxPlayers,
      2,
      8,
      presets.cepat.maxPlayers,
    ),
    rounds: clampInteger(rematch.rounds, 1, 10, presets.cepat.rounds),
    drawTime: clampInteger(rematch.drawTime, 15, 255, presets.cepat.drawTime),
    judgeTime: clampInteger(rematch.judgeTime, 5, 255, presets.cepat.judgeTime),
  };

  const presetMatch = Object.entries(presets).find(([, presetConfig]) =>
    (Object.keys(presetConfig) as Array<keyof RoomConfig>).every(
      (key) => presetConfig[key] === config[key],
    ),
  )?.[0] as Exclude<PresetId, "custom"> | undefined;

  return { preset: presetMatch ?? "custom", config };
}

export function CreatePage() {
  usePageTitle("Buat room");

  const navigate = useNavigate();
  const location = useLocation();
  const session = usePlayerSession();
  const rematchConfig = (location.state as CreateLocationState | null)?.rematch;
  const [initialConfig] = useState(() => resolveInitialConfig(rematchConfig));
  const [nickname, setNickname] = useState(session.nickname ?? "");
  const nicknameEdited = useRef(false);
  const [avatar, setAvatar] = useState(session.avatar ?? randomAvatar());
  const backgroundColor = session.backgroundColor;
  const setBackgroundColor = usePlayerSession((state) => state.setBackgroundColor);
  const [preset, setPreset] = useState<PresetId>(initialConfig.preset);
  const [config, setConfig] = useState<RoomConfig>(initialConfig.config);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAccount()
      .then((account) => {
        if (active && !nicknameEdited.current) setNickname(account.name.slice(0, 50));
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const createMutation = useMutation({
    mutationFn: createRoom,
    onSuccess: (playerSession) => {
      rememberPlayerSession(playerSession);
      navigate(`/rooms/${playerSession.room.code}`);
    },
    onError: () => playSound('error'),
  });

  function applyPreset(id: Exclude<PresetId, "custom">) {
    setPreset(id);
    setConfig(presets[id]);
  }

  function updateConfig(patch: Partial<RoomConfig>) {
    setConfig((current) => ({ ...current, ...patch }));
    setPreset("custom");
  }

  function randomizeProfile() {
    nicknameEdited.current = true;
    setNickname(randomNickname());
    setAvatar(randomAvatar());
    const randomColor = playerBackgrounds[Math.floor(Math.random() * playerBackgrounds.length)].value;
    setBackgroundColor(randomColor);
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedNickname = nickname.trim();

    if (!trimmedNickname) {
      setFormError("Isi nickname dulu, ya.");
      return;
    }

    setFormError(null);
    createMutation.mutate({
      nickname: trimmedNickname,
      avatar,
      background_color: backgroundColor,
      max_players: config.maxPlayers,
      total_rounds: config.rounds,
      draw_time: config.drawTime,
      judge_time: config.judgeTime,
    });
  }

  return (
    <div className="flex flex-col items-baseline min-h-dvh bg-bg">
      <SiteHeader />

      <main className="mx-auto my-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
        <div className="mb-6 flex w-full flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-accent">Buat room baru</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-on-bg sm:text-5xl">
              Baru gambar bareng.
            </h1>
          </div>
          <div className="flex items-center group mr-2">
            <ArrowBigUpDashIcon className="mr-1 -rotate-90 group-hover:text-on-bg text-on-bg-muted transition-colors" />
            <Link
              to="/"
              className="hidden text-lg font-semibold text-on-bg-muted transition hover:text-on-bg sm:inline"
            >
              Beranda
            </Link>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-5 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]"
        >
          <section className="card relative overflow-hidden p-6 sm:p-7">
            <DoodleStar className="absolute -right-5 -top-5 size-28 text-accent/25" />
            <p className="eyebrow">01 — Profil</p>

            <label
              htmlFor="nickname"
              className="mt-6 block font-sans text-base font-bold text-ink"
            >
              Nickname
            </label>
            <div className="relative mt-2">
              <input
                id="nickname"
                value={nickname}
                onChange={(event) => {
                  nicknameEdited.current = true;
                  setNickname(event.target.value.slice(0, 50));
                  setFormError(null);
                }}
                className="field pr-24"
                placeholder="Misalnya: Bebek Misterius"
                maxLength={50}
                autoComplete="nickname"
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm absolute right-1.5 top-1/2 min-h-11 -translate-y-1/2"
                onClick={randomizeProfile}
              >
                <Dices className="size-3.5" />
                Acak
              </button>
            </div>
            <p className="mt-1.5 text-right text-xs font-medium text-muted">
              {nickname.length}/50
            </p>

            <p className="mt-5 text-sm font-bold text-ink">Avatar</p>
            <div className="mt-2">
              <AvatarPicker value={avatar} onChange={setAvatar} />
            </div>

            <p className="mt-5 text-sm font-bold text-ink">Warna kartu profil</p>
            <div className="mt-3">
              <PlayerBackgroundPicker value={backgroundColor} onChange={setBackgroundColor} />
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
              <Avatar
                name={nickname.trim() || "Kamu"}
                emoji={avatar}
                profileColor={backgroundColor}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Tampilanmu di room
                </p>
                <p className="truncate font-display text-lg font-extrabold">
                  {nickname.trim() || "Nama kamu"}
                </p>
              </div>
            </div>
          </section>

          <div className="grid content-start gap-5">
            <section className="card p-6 sm:p-7">
              <p className="eyebrow">02 — Aturan main</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {presetDetails.map((item) => {
                  const active = preset === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyPreset(item.id)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition",
                        active
                          ? "border-accent bg-accent/10 ring-2 ring-accent"
                          : "border-line bg-surface-2 hover:border-accent/60",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink">{item.label}</span>
                        {active && <Check className="size-4 text-accent" />}
                      </span>
                      <span className="mt-1 block text-sm font-medium leading-snug text-muted">
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={preset === "custom"}
                  onClick={() => setPreset("custom")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition",
                    preset === "custom"
                      ? "border-accent bg-accent/10 ring-2 ring-accent"
                      : "border-line bg-surface-2 hover:border-accent/60",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">Custom</span>
                    {preset === "custom" && (
                      <Check className="size-4 text-accent" />
                    )}
                  </span>
                  <span className="mt-1 block text-sm font-medium leading-snug text-muted">
                    Atur sendiri semuanya
                  </span>
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Stepper
                  label="Jumlah pemain"
                  value={config.maxPlayers}
                  min={2}
                  max={8}
                  suffix="pemain"
                  onChange={(value) => updateConfig({ maxPlayers: value })}
                />
                <Stepper
                  label="Jumlah ronde"
                  value={config.rounds}
                  min={1}
                  max={10}
                  suffix="ronde"
                  onChange={(value) => updateConfig({ rounds: value })}
                />

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink">
                    <PencilLineIcon />
                    Waktu menggambar
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {drawTimeOptions.map((seconds) => (
                      <OptionChip
                        key={seconds}
                        active={config.drawTime === seconds}
                        label={`${seconds} dtk`}
                        onClick={() => updateConfig({ drawTime: seconds })}
                      />
                    ))}

                    <div className="relative ml-0 sm:ml-1 w-full sm:w-58">
                      <input
                        key={config.drawTime}
                        type="number"
                        aria-label="Waktu menggambar custom dalam detik"
                        className="field rounded-full h-10 w-full pr-9 text-center focus:outline-none! focus:ring-0! [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        min={30}
                        step={1}
                        defaultValue={config.drawTime}
                        onKeyDown={(e) => {
                          if (["e", "E", "+", "-"].includes(e.key))
                            e.preventDefault();
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                        onBlur={(e) => {
                          const value = e.target.value;
                          const seconds =
                            value === ""
                              ? config.drawTime
                              : Math.max(15, Math.round(Number(value)));

                          e.target.valueAsNumber = seconds;
                          if (seconds !== config.drawTime) updateConfig({ drawTime: seconds });
                        }}                      />

                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
                        dtk
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink">
                    <StarIcon />
                    Waktu menilai
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {judgeTimeOptions.map((seconds) => (
                      <OptionChip
                        key={seconds}
                        active={config.judgeTime === seconds}
                        label={`${seconds} dtk`}
                        onClick={() => updateConfig({ judgeTime: seconds })}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="card relative overflow-hidden p-6 sm:p-7">
              <span className="tape -top-2 right-10 rotate-6" />
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="eyebrow">03 — Ringkasan</p>
                  <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                    {config.rounds} ronde, {config.maxPlayers} pemain.
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="chip text-base">
                      <Users className="size-3.5" />
                      {config.maxPlayers} kursi
                    </span>
                    <span className="chip text-base">
                      {config.drawTime} dtk gambar
                    </span>
                    <span className="chip text-base">
                      {config.judgeTime} dtk nilai
                    </span>
                    <span className="chip text-base">{config.rounds} ronde</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg shrink-0 disabled:translate-y-0"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending
                    ? "Membuat room…"
                    : "Buat room"}
                </button>
              </div>

              {(formError || createMutation.error) && (
                <div className="mt-4">
                  <ErrorNotice
                    message={
                      formError ?? getApiErrorMessage(createMutation.error)
                    }
                  />
                </div>
              )}
            </section>
          </div>
        </form>
      </main>
    </div>
  );
}
