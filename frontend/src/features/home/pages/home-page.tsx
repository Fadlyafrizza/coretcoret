import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import gsap from "gsap";
import { SiteHeader } from "../../../shared/components/site-header";
import { Avatar } from "../../../shared/components/avatar";
import {
  DoodleDots,
  DoodleSpiral,
  DoodleStar,
  DoodleUnderline,
} from "../../../shared/components/doodles";
import { usePageTitle } from "../../../shared/hooks/use-page-title";
import { usePlayerSession } from "../../session/session.store";

const roomCodePattern = /[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g;


export function HomePage() {
  usePageTitle("CoretYuk — Coret bareng, ketawa bareng");

  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const [roomCode, setRoomCode] = useState("");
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
      // gsap.from("[data-hero-card]", {
      //   y: 24,
      //   opacity: 0,
      //   rotate: 8,
      //   duration: 0.8,
      //   delay: 0.15,
      //   ease: "power3.out",
      // });
    }, heroRef);

    return () => context.revert();
  }, []);

  const canJoin = roomCode.length === 6;
  const canResume = Boolean(session.playerToken && session.roomCode);

  function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (canJoin) {
      navigate(`/rooms/${roomCode}`);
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
          // className="mx-auto grid w-full max-w-7xl gap-14 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.03fr_0.97fr] lg:items-center lg:gap-10 lg:pt-12"
          className="mx-auto \ w-full max-w-7xl gap-14 px-5 pb-20 pt-8 sm:px-8  lg:items-center lg:gap-10 lg:pt-12"
        >
          <section className="max-w-2xl">
            <p data-hero-reveal className="eyebrow text-accent">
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

            <p data-hero-reveal className="mt-7 max-w-lg text-base leading-relaxed text-on-bg-muted sm:text-lg">
              {/*Satu tema, semua menggambar, lalu saling nilai. Tanpa install,
              tanpa akun — cukup kode room dan teman-temanmu.*/}
            </p>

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
              className="sketch-frame z-50 mt-8 w-full max-w-xl rounded-lg  p-4"
            >
              <div className="flex flex-col gap-6 sm:flex-row">
                <input
                  id="room-code"
                  value={roomCode}
                  onChange={(event) =>
                    setRoomCode(
                      event.target.value
                        .toUpperCase()
                        .match(roomCodePattern)
                        ?.join("") ?? "",
                    )
                  }
                  placeholder="KODE ROOM"
                  autoComplete="off"
                  spellCheck={false}
                  inputMode="text"
                  maxLength={6}
                  className="field h-12 flex-1 rounded-lg border-on-bg/20 font-mono text-base font-bold uppercase tracking-[0.28em] text-ink placeholder:tracking-[0.18em] placeholder:text-muted/60"
                />
                <button
                  type="submit"
                  className="btn btn-secondary h-12 px-6"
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

          {/*<section className="relative mx-auto w-full max-w-[540px] px-3 sm:px-6 lg:px-0">
            <DoodleArrow className="absolute -left-3 -top-10 z-10 size-24 rotate-12 text-accent/60 sm:-left-8" />
            <DoodleSquiggle className="absolute -top-6 right-0 w-40 text-on-bg/25" />

            <div
              data-hero-card
              className="card relative -rotate-[1.8deg] rounded-[30px] border border-line bg-surface p-4 text-ink shadow-[0_40px_90px_-40px_rgba(0,0,0,0.65)] sm:p-5"
            >
              <span className="tape -top-3 left-10 -rotate-6" />
              <div className="flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="eyebrow">Room</p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold tracking-[0.18em]">
                    7KQ2M9
                  </p>
                </div>
                <span className="chip">
                  <span className="size-1.5 rounded-full bg-success" />
                  Menunggu host
                </span>
              </div>

              <div className="sketch-frame relative mt-4 overflow-hidden rounded-[22px] border border-line bg-canvas p-3">
                <div
                  className="dot-grid absolute inset-0 opacity-40"
                  aria-hidden="true"
                />
                <svg
                  viewBox="0 0 420 280"
                  className="filter-pencil relative w-full text-ink"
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
                  <g fill="var(--accent)" stroke="var(--ink)" strokeWidth="3">
                    <path d="m60 62 4 9 9 1-7 7 2 9-8-4-8 4 2-9-7-7 9-1Z" />
                    <path d="m354 58 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />
                    <circle cx="330" cy="190" r="6" />
                    <circle cx="90" cy="210" r="4" />
                  </g>
                  <g
                    stroke="var(--ink)"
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
                <div className="flex items-center">
                  <div className="flex -space-x-2.5">
                    {previewPlayers.map((emoji, index) => (
                      <Avatar
                        key={emoji}
                        name={`Pemain ${index + 1}`}
                        emoji={emoji}
                        size="sm"
                        className="border-2 border-surface"
                      />
                    ))}
                  </div>
                  <span className="ml-2 text-xs font-bold text-muted">
                    +3 teman
                  </span>
                </div>
                <span className="chip max-w-[210px] truncate">
                  <PencilLine className="size-3.5 text-accent" />
                  Kucing astronot
                </span>
              </div>
            </div>

            <div className="card absolute -bottom-12 right-1 flex rotate-1 items-center gap-2.5 rounded-2xl px-4 py-3 sm:-right-4">
              <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-ink">
                <Timer className="size-4" />
              </span>
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-wider text-muted">
                  Sisa waktu
                </p>
                <p className="font-display text-xl font-extrabold tabular-nums">
                  0:42
                </p>
              </div>
            </div>

            <div className="card absolute -left-2 top-1/3 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:-left-7 sm:flex">
              <Trophy className="size-4 text-accent" />
              <span className="text-xs font-extrabold">3 ronde · 60 dtk</span>
            </div>
          </section>*/}
        </main>
      </div>
    </div>
  );
}
