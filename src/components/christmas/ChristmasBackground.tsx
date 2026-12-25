"use client";

import { useMemo, useSyncExternalStore } from "react";
import Snowfall from "react-snowfall";
import "@/app/home-christmas.css";

interface SnowflakePaletteItem {
  stroke: string;
  halo: string;
}

const SNOWFLAKE_PALETTE: SnowflakePaletteItem[] = [
  { stroke: "#BDD6EC", halo: "rgba(162, 192, 218, 0.18)" }, // Very soft sky tint
  { stroke: "#C9DDF0", halo: "rgba(174, 200, 224, 0.16)" }, // Whisper ice blue
  { stroke: "#D4E4F3", halo: "rgba(182, 206, 228, 0.16)" }, // Pale frost blue
  { stroke: "#C9D6E2", halo: "rgba(170, 186, 202, 0.14)" }, // Light silver mist
  { stroke: "#D9E6F2", halo: "rgba(180, 204, 224, 0.18)" }, // Soft pearl frost
];

const SPRITE_SIZE = 64;
const CENTER = SPRITE_SIZE / 2;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_QUERY = "(max-width: 767px)";

function drawDendriteBranch(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r);

  // Outer chevron branches
  ctx.moveTo(0, -r * 0.68);
  ctx.lineTo(-r * 0.25, -r * 0.88);
  ctx.moveTo(0, -r * 0.68);
  ctx.lineTo(r * 0.25, -r * 0.88);

  // Inner chevron branches
  ctx.moveTo(0, -r * 0.38);
  ctx.lineTo(-r * 0.2, -r * 0.55);
  ctx.moveTo(0, -r * 0.38);
  ctx.lineTo(r * 0.2, -r * 0.55);

  ctx.stroke();
}

function drawCrystalStarBranch(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r);

  // Spearhead tip
  ctx.moveTo(0, -r * 0.96);
  ctx.lineTo(-r * 0.14, -r * 0.72);
  ctx.lineTo(0, -r * 0.58);
  ctx.lineTo(r * 0.14, -r * 0.72);
  ctx.closePath();

  // Inner hexagonal ring segment
  ctx.moveTo(-r * 0.22, -r * 0.34);
  ctx.lineTo(r * 0.22, -r * 0.34);

  ctx.stroke();
}

function drawFernBranch(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r * 0.98);

  // Three delicate pairs of angled barbs
  for (const [pos, len] of [
    [0.32, 0.22],
    [0.56, 0.26],
    [0.78, 0.18],
  ]) {
    ctx.moveTo(0, -r * pos);
    ctx.lineTo(-r * len, -r * (pos + 0.15));
    ctx.moveTo(0, -r * pos);
    ctx.lineTo(r * len, -r * (pos + 0.15));
  }

  ctx.stroke();
}

function drawMinimalStarBranch(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  // Main ray
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -r);
  ctx.moveTo(0, -r * 0.62);
  ctx.lineTo(-r * 0.16, -r * 0.76);
  ctx.moveTo(0, -r * 0.62);
  ctx.lineTo(r * 0.16, -r * 0.76);
  ctx.stroke();

  // Short intermediate ray (rotated 30deg)
  ctx.save();
  ctx.rotate(Math.PI / 6);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.18);
  ctx.lineTo(0, -r * 0.56);
  ctx.stroke();
  ctx.restore();
}

const BRANCH_DRAWERS = [
  drawDendriteBranch,
  drawCrystalStarBranch,
  drawFernBranch,
  drawMinimalStarBranch,
];

function createSnowflakeSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];
  const radius = 26;

  SNOWFLAKE_PALETTE.forEach((palette, paletteIndex) => {
    const drawBranch = BRANCH_DRAWERS[paletteIndex % BRANCH_DRAWERS.length];

    // Create two shape variants per color for rich visual variety
    const variants = [
      drawBranch,
      BRANCH_DRAWERS[(paletteIndex + 1) % BRANCH_DRAWERS.length],
    ];

    variants.forEach((variantDrawer) => {
      const canvas = document.createElement("canvas");
      canvas.width = SPRITE_SIZE;
      canvas.height = SPRITE_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.translate(CENTER, CENTER);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Draw frosty hairline halo first so flakes stand out cleanly on white backgrounds
      ctx.strokeStyle = palette.halo;
      ctx.lineWidth = 5.2;
      for (let arm = 0; arm < 6; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 3);
        variantDrawer(ctx, radius);
        ctx.restore();
      }

      // Draw crisp winter-colored snowflake core
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = 3.2;
      for (let arm = 0; arm < 6; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 3);
        variantDrawer(ctx, radius);
        ctx.restore();
      }

      // Subtle crystalline center core
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = palette.stroke;
      ctx.fill();

      sprites.push(canvas);
    });
  });

  return sprites;
}

function subscribeMediaQuery(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function useMediaQuery(query: string, serverFallback = false): boolean {
  return useSyncExternalStore(
    (callback) => subscribeMediaQuery(query, callback),
    () => window.matchMedia(query).matches,
    () => serverFallback,
  );
}

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

const SNOWFALL_STYLE: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  width: "100vw",
  height: "100vh",
  pointerEvents: "none",
};

const SNOWFLAKE_SPEED: [number, number] = [0.5, 1.8];
const SNOWFLAKE_WIND: [number, number] = [-0.5, 1.0];
const SNOWFLAKE_OPACITY: [number, number] = [0.4, 0.78];
const SNOWFLAKE_ROTATION_SPEED: [number, number] = [-1.0, 1.0];
const SNOWFLAKE_RADIUS: [number, number] = [12, 24];

function CornerPineSprig({
  className,
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {/* Delicate frosted pine branch stem */}
      <path
        d="M-6 4 C34 18, 86 38, 154 78"
        stroke="#9CB4C9"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M28 16 C42 42, 58 64, 82 90"
        stroke="#A9BFD3"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Upper pine needles */}
      <g stroke="#B3C6D8" strokeWidth="1.1" strokeLinecap="round" opacity="0.55">
        <path d="M12 10 L26 2" />
        <path d="M22 14 L38 5" />
        <path d="M36 20 L54 11" />
        <path d="M52 27 L70 18" />
        <path d="M68 35 L86 25" />
        <path d="M84 43 L102 34" />
        <path d="M100 51 L118 42" />
        <path d="M116 59 L134 51" />
        <path d="M132 68 L149 62" />
      </g>
      {/* Lower pine needles */}
      <g stroke="#C5D5E5" strokeWidth="1.1" strokeLinecap="round" opacity="0.6">
        <path d="M16 12 L10 30" />
        <path d="M32 18 L24 38" />
        <path d="M48 25 L41 46" />
        <path d="M64 33 L58 55" />
        <path d="M82 41 L78 63" />
        <path d="M98 49 L96 71" />
        <path d="M116 58 L114 78" />
        <path d="M134 67 L135 84" />
      </g>
      {/* Secondary twig needles */}
      <g stroke="#DCEAF5" strokeWidth="1.05" strokeLinecap="round" opacity="0.7">
        <path d="M38 32 L26 42" />
        <path d="M48 46 L34 58" />
        <path d="M58 60 L44 73" />
        <path d="M68 74 L55 86" />
        <path d="M44 40 L60 36" />
        <path d="M54 54 L70 50" />
        <path d="M64 68 L80 65" />
      </g>
      {/* Subtle frost berries / silver buds */}
      <circle cx="58" cy="30" r="2.2" fill="#DCEAF5" stroke="#B6CADE" strokeWidth="0.7" />
      <circle cx="64" cy="34" r="1.7" fill="#FFFFFF" stroke="#C5D5E5" strokeWidth="0.6" />
      <circle cx="106" cy="54" r="2" fill="#DCEAF5" stroke="#B6CADE" strokeWidth="0.7" />
      <circle cx="112" cy="58" r="1.5" fill="#FFFFFF" stroke="#C5D5E5" strokeWidth="0.6" />
      <circle cx="52" cy="58" r="1.8" fill="#DCEAF5" stroke="#B6CADE" strokeWidth="0.6" />
    </svg>
  );
}

function HangingSnowflake({
  lineHeight,
  size,
  className,
}: {
  lineHeight: number;
  size: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex flex-col items-center ${className ?? ""}`}
    >
      <div
        className="w-px bg-linear-to-b from-[#C5D5E5]/20 via-[#B8CBE0]/55 to-[#C5D5E5]/70"
        style={{ height: `${lineHeight}px` }}
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className="-mt-0.5 drop-shadow-[0_1px_2px_rgba(148,175,204,0.22)]"
      >
        <g
          transform="translate(18 18)"
          stroke="#B5C9DE"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path d="M0 0 L0 -14" />
              <path d="M0 -8.5 L-3.6 -11.4" />
              <path d="M0 -8.5 L3.6 -11.4" />
              <path d="M0 -4.8 L-2.4 -6.6" />
              <path d="M0 -4.8 L2.4 -6.6" />
            </g>
          ))}
          <circle cx="0" cy="0" r="1.6" fill="#DCEAF5" />
        </g>
      </svg>
    </div>
  );
}

function SparkleStar({
  size,
  className,
}: {
  size: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2 L13.8 10.2 L22 12 L13.8 13.8 L12 22 L10.2 13.8 L2 12 L10.2 10.2 Z"
        fill="#DCEAF5"
        stroke="#B5C9DE"
        strokeWidth="0.9"
      />
    </svg>
  );
}

export default function ChristmasBackground() {
  const isClient = useIsClient();
  const prefersReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY, false);
  const isMobile = useMediaQuery(MOBILE_QUERY, false);

  const snowflakeImages = useMemo<HTMLCanvasElement[]>(() => {
    if (!isClient || prefersReducedMotion) return [];
    return createSnowflakeSprites();
  }, [isClient, prefersReducedMotion]);

  const snowflakeCount = isMobile ? 26 : 45;

  if (!isClient) {
    return null;
  }

  return (
    <>
      {/* Subtle frosted corner foliage & delicate hanging snowflakes framing the top of the homepage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-30 h-64 overflow-hidden select-none"
      >
        <CornerPineSprig className="absolute top-0 left-0 w-28 sm:w-40 md:w-52 opacity-75" />
        <CornerPineSprig
          flip
          className="absolute top-0 right-0 w-28 sm:w-40 md:w-52 opacity-75"
        />

        {/* Delicate hanging crystal snowflakes positioned in quiet edge space */}
        <div className="hidden md:flex absolute top-0 left-6 lg:left-10 gap-5 opacity-80">
          <HangingSnowflake
            lineHeight={56}
            size={22}
            className="christmas-sway"
          />
          <HangingSnowflake
            lineHeight={30}
            size={15}
            className="christmas-sway-delayed"
          />
        </div>
        <div className="hidden md:flex absolute top-0 right-6 lg:right-10 gap-5 opacity-80">
          <HangingSnowflake
            lineHeight={34}
            size={15}
            className="christmas-sway-delayed"
          />
          <HangingSnowflake
            lineHeight={62}
            size={22}
            className="christmas-sway"
          />
        </div>

        {/* Whisper-light winter sparkle stars */}
        <SparkleStar
          size={13}
          className="hidden sm:block absolute top-28 left-[14%] christmas-twinkle"
        />
        <SparkleStar
          size={11}
          className="hidden sm:block absolute top-24 right-[15%] christmas-twinkle-delayed"
        />
        <SparkleStar
          size={10}
          className="hidden lg:block absolute top-44 right-[7%] christmas-twinkle"
        />
      </div>

      {/* Realistic snowfall powered by react-snowfall (disabled when reduced motion is preferred) */}
      {!prefersReducedMotion && snowflakeImages.length > 0 && (
        <div
          aria-hidden="true"
          data-christmas-background="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
        >
          <Snowfall
            snowflakeCount={snowflakeCount}
            images={snowflakeImages}
            radius={SNOWFLAKE_RADIUS}
            speed={SNOWFLAKE_SPEED}
            wind={SNOWFLAKE_WIND}
            opacity={SNOWFLAKE_OPACITY}
            rotationSpeed={SNOWFLAKE_ROTATION_SPEED}
            changeFrequency={220}
            style={SNOWFALL_STYLE}
          />
        </div>
      )}
    </>
  );
}
