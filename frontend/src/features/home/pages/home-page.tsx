import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent, KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, PencilLine } from "lucide-react";
import gsap from "gsap";
import { SiteHeader } from "../../../shared/components/site-header";
import { Avatar } from "../../../shared/components/avatar";
import {
  DoodleArrow,
  DoodleDots,
  DoodleSpiral,
  DoodleSquiggle,
  DoodleStar,
  DoodleUnderline,
} from "../../../shared/components/doodles";
import { usePageTitle } from "../../../shared/hooks/use-page-title";
import { usePlayerSession } from "../../session/session.store";

const roomCodePattern = /[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g;
const roomCodeLength = 6;

export function HomePage() {
  usePageTitle("CoretYuk — Coret bareng, ketawa bareng");

  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const [roomCode, setRoomCode] = useState<string[]>(Array(roomCodeLength).fill(""));
  const roomCodeInputs = useRef<(HTMLInputElement | null)[]>([]);
  const session = usePlayerSession();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => {
      gsap.from("[data-hero-reveal]", {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
      });
      gsap.from("[data-hero-card]", {
        y: 24,
        opacity: 0,
        rotate: 8,
        duration: 0.8,
        delay: 0.15,
        ease: "power3.out",
      });
    }, heroRef);

    return () => context.revert();
  }, []);

  const canJoin = roomCode.every(Boolean);
  const canResume = Boolean(session.playerToken && session.roomCode);

  function updateRoomCode(index: number, value: string) {
    const characters = value.toUpperCase().match(roomCodePattern) ?? [];
    const nextRoomCode = [...roomCode];

    characters.slice(0, roomCodeLength - index).forEach((character, offset) => {
      nextRoomCode[index + offset] = character;
    });

    setRoomCode(nextRoomCode);

    if (characters.length > 0) {
      const nextIndex = Math.min(index + characters.length, roomCodeLength - 1);
      roomCodeInputs.current[nextIndex]?.focus();
    }
  }

  function handleRoomCodeChange(index: number, value: string) {
    if (!value) {
      const nextRoomCode = [...roomCode];
      nextRoomCode[index] = "";
      setRoomCode(nextRoomCode);
      return;
    }

    updateRoomCode(index, value);
  }

  function handleRoomCodePaste(
    index: number,
    event: ClipboardEvent<HTMLInputElement>,
  ) {
    event.preventDefault();
    updateRoomCode(index, event.clipboardData.getData("text"));
  }

  function handleRoomCodeKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      roomCodeInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < roomCodeLength - 1) {
      event.preventDefault();
      roomCodeInputs.current[index + 1]?.focus();
    } else if (event.key === "Backspace" && !roomCode[index] && index > 0) {
      roomCodeInputs.current[index - 1]?.focus();
    }
  }

  function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (canJoin) {
      navigate(`/rooms/${roomCode.join("")}`);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <DoodleStar className="absolute -right-10 top-24 size-56 text-accent/15" />
        <DoodleDots className="absolute -left-8 bottom-24 size-28 text-on-bg/15" />
        <DoodleSpiral className="absolute bottom-10 right-1/4 size-20 text-on-bg/10" />
      </div>

      <div className="relative">
        <SiteHeader />

        <main
          ref={heroRef}
          className="mx-auto grid w-full max-w-7xl gap-14 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.03fr_0.97fr] lg:items-center lg:gap-10 lg:pt-12"
          // className="mx-auto \ w-full max-w-7xl gap-14 px-5 pb-20 pt-8 sm:px-8  lg:items-center lg:gap-10 lg:pt-12"
        >
          <section className="max-w-2xl">
            <p data-hero-reveal className="eyebrow text-accent text-2xl">
              Game gambar multiplayer
            </p>
            <h1
              data-hero-reveal
              className="mt-4 font-display text-[clamp(3rem,7.4vw,5.9rem)] font-extrabold leading-[0.92] tracking-[-0.06em] text-on-bg"
            >
              Coret bareng,
              <br />
              <span className="relative inline-block text-accent">
                ketawa bareng.
                <DoodleUnderline className="absolute -bottom-3 left-0 w-full text-accent/80" />
              </span>
            </h1>
            <div
              data-hero-reveal
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link to="/create" className="btn btn-primary btn-lg">
                Buat room
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <form
              data-hero-reveal
              onSubmit={handleJoin}
              className="card z-50 mt-8 w-full max-w-xl rounded-lg p-4"
            >
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <fieldset className="min-w-0 flex-1">
                  <legend className="mb-2 font-display text-lg font-bold text-ink">
                    Kode room
                  </legend>
                  <div className="grid grid-cols-6 gap-2">
                    {roomCode.map((character, index) => (
                      <input
                        key={index}
                        ref={(element) => {
                          roomCodeInputs.current[index] = element;
                        }}
                        value={character}
                        onChange={(event) =>
                          handleRoomCodeChange(index, event.currentTarget.value)
                        }
                        onKeyDown={(event) => handleRoomCodeKeyDown(index, event)}
                        onPaste={(event) => handleRoomCodePaste(index, event)}
                        aria-label={`Karakter ${index + 1} dari ${roomCodeLength}`}
                        aria-describedby="room-code-help"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        autoCapitalize="characters"
                        spellCheck={false}
                        inputMode="text"
                        maxLength={roomCodeLength}
                        className="field h-14 min-w-0 rounded-lg px-0 text-center font-mono text-xl font-bold uppercase text-ink"
                      />
                    ))}
                  </div>
                </fieldset>
                <button
                  type="submit"
                  className="btn btn-secondary h-12 px-6 mt-0 sm:mt-9"
                  disabled={!canJoin}
                >
                  Gabung
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </form>

            {canResume && session.roomCode && (
              <Link
                data-hero-reveal
                to={`/rooms/${session.roomCode}`}
                className="group mt-4 inline-flex items-center gap-3 rounded-2xl border border-on-bg/15 bg-on-bg/5 px-3 py-2 text-sm font-semibold text-on-bg transition-colors hover:bg-on-bg/10"
              >
                <Avatar
                  name={session.nickname ?? "Kamu"}
                  emoji={session.avatar}
                  size="sm"
                />
                <span>
                  Lanjutkan room{" "}
                  <span className="font-mono tracking-wider text-accent">
                    {session.roomCode}
                  </span>
                </span>
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
            )}
          </section>

          <section className="relative mx-auto w-full max-w-[540px] px-3 sm:px-6 lg:px-0">
            <DoodleArrow className="absolute -left-3 -top-10 z-10 size-24 rotate-12 text-accent/60 sm:-left-8" />
            <DoodleSquiggle className="absolute -top-6 right-0 w-40 text-on-bg/25" />

            <div
              data-hero-card
              className="card relative -rotate-[1.8deg] rounded-[30px] border border-line bg-surface p-4 text-ink shadow-[0_40px_90px_-40px_rgba(0,0,0,0.65)] sm:p-5"
            >
              <span className="tape -top-3 left-10 -rotate-6" />
              <div className="flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="eyebrow text-lg">Room</p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold tracking-[0.18em]">
                    7KQ2XX
                  </p>
                </div>
                <span className="chip">
                  By Flaren
                </span>
              </div>

              <div className="relative mt-4 overflow-hidden rounded-[22px] border border-line bg-canvas p-3">
                <div
                  className="dot-grid absolute inset-0 opacity-40"
                  aria-hidden="true"
                />
                <svg
                  viewBox="0 0 420 280"
                  className="filter-pencil relative w-full text-[#20231f]"
                  role="img"
                  aria-label="Contoh gambar kucing astronot"
                >
                  <g
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M126 186c12-34 40-54 84-54s73 20 85 54" />
                    <path d="M150 181c-8 26-7 46 3 59h114c10-13 11-33 3-59" />
                    <path d="M178 128c-9-14-15-27-13-44 18 5 29 12 38 23" />
                    <path d="M242 128c9-14 15-27 13-44-18 5-29 12-38 23" />
                    <path d="M168 130c6-12 18-19 42-19s36 7 42 19c8 15 3 34-9 44-10 9-21 13-33 13s-23-4-33-13c-12-10-17-29-9-44Z" />
                    <path d="M190 139c2 3 5 3 7 0M223 139c2 3 5 3 7 0" />
                    <path d="M206 153c2 3 6 3 8 0" />
                    <path d="M196 161c6 4 16 4 22 0" />
                    <path d="M187 155 164 149M187 161l-24 2M233 155l23-6M233 161l24 2" />
                    <path d="M157 128c-20 6-28 24-20 40 6 12 18 16 31 11" />
                    <path d="M263 128c20 6 28 24 20 40-6 12-18 16-31 11" />
                    <path d="M170 111c8-12 18-17 40-17s32 5 40 17" />
                    <path d="M187 226v20M233 226v20M164 249h46M210 249h46" />
                    <path d="M184 195h52" />
                    <path d="M195 195v18h30v-18" />
                  </g>
                  <g fill="#e4b64b" stroke="#20231f" strokeWidth="3">
                    <path d="m60 62 4 9 9 1-7 7 2 9-8-4-8 4 2-9-7-7 9-1Z" />
                    <path d="m354 58 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />
                    <circle cx="330" cy="190" r="6" />
                    <circle cx="90" cy="210" r="4" />
                  </g>
                  <g
                    stroke="#20231f"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                  >
                    <path d="M68 110c8-6 16-6 24 0M332 116c7-5 14-5 21 0" />
                    <path d="M300 90c-5-12 8-18 14-8 5 9-4 16-14 8Z" />
                  </g>
                </svg>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <span className="chip max-w-53 truncate">
                  <PencilLine className="size-3.5 text-accent" />
                  Kucing astronot
                </span>
              </div>
            </div>

          </section>
        </main>
      </div>
    </div>
  );
}
