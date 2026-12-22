/*
 * Kit de efeitos do ClassWars (catálogo docs/referencias/animacoes.md).
 * Regras: só transform/opacity, cores chapadas (lime/branco; dourado só troféu; vermelho só erro/dano),
 * todos respeitam prefers-reduced-motion. Estilos em src/styles.css (bloco "fx").
 *
 *   import { burstAt, ringAt, floatNumber, hitStop, useShake, Stamp, Confetti } from "@/components/fx";
 */
export { fxLayer, pointOf, type FxPoint, type FxTarget } from "./layer";
export { Burst, burstAt, type BurstOptions } from "./Burst";
export { ImpactRing, ringAt, type RingTone, type RingOptions } from "./ImpactRing";
export { FloatingNumber, floatNumber, type FloatTone, type FloatOptions } from "./FloatingNumber";
export { CountUp, Odometer } from "./CountUp";
export { useShake, type Shake } from "./useShake";
export { hitStop } from "./hitStop";
export { Stamp, type StampTone } from "./Stamp";
export { Confetti } from "./Confetti";
export { ToastStack, useToastStack, type FxToast } from "./Toast";
export { Skeleton, SkeletonList } from "./Skeleton";
export { Streak } from "./Streak";
export { HoldToConfirm } from "./HoldToConfirm";
export { KeyButton, type KeyButtonProps } from "./KeyButton";
export { SwapIcon, useFlag } from "./CopyCheck";
export { useRipple, rippleOn } from "./useRipple";
export { UnderlineTabs, Segmented, type TabOption } from "./Tabs";
export { diagonalWipe, useWipeNavigate } from "./DiagonalWipe";
export { Stagger, StaggerItem, staggerList, staggerItem } from "./Stagger";
export { CountBadge } from "./CountBadge";
export { TurnRing } from "./TurnRing";
