export type ThemeName = "modern" | "premium" | "studio" | "minimal" | "enterprise" | "creative";
export type ThemeMode = "light" | "dark" | "system";
export type ThemeDensity = "compact" | "normal" | "comfortable";
export type ThemeRadius = "sharp" | "rounded" | "soft";
export type ThemeMaterial = "flat" | "elevated" | "glass" | "solid";
export type ThemeMotion = "subtle" | "spring" | "mechanical" | "none";

export interface SindreThemeOptions {
  theme?: ThemeName;
  mode?: ThemeMode;
  density?: ThemeDensity;
  radius?: ThemeRadius;
  material?: ThemeMaterial;
  motion?: ThemeMotion;
  /** #RGB 或 #RRGGBB。显式传 null 清除从父主题继承的品牌色。 */
  brandColor?: string | null;
  fontFamily?: string | null;
  shadow?: string | null;
}

export interface ResolvedSindreTheme {
  readonly theme: ThemeName;
  readonly mode: ThemeMode;
  readonly density: ThemeDensity;
  readonly radius: ThemeRadius;
  readonly material: ThemeMaterial;
  readonly motion: ThemeMotion;
  readonly brandColor: string | null;
  readonly onBrandColor: string | null;
  readonly fontFamily: string | null;
  readonly shadow: string | null;
}

type Axes = Pick<ResolvedSindreTheme, "density" | "radius" | "material" | "motion">;
export const sindreThemePresets: Readonly<Record<ThemeName, Axes>> = Object.freeze({
  modern: Object.freeze({ density: "normal", radius: "rounded", material: "flat", motion: "subtle" }),
  premium: Object.freeze({ density: "comfortable", radius: "soft", material: "elevated", motion: "spring" }),
  studio: Object.freeze({ density: "compact", radius: "sharp", material: "solid", motion: "mechanical" }),
  minimal: Object.freeze({ density: "compact", radius: "sharp", material: "flat", motion: "none" }),
  enterprise: Object.freeze({ density: "normal", radius: "rounded", material: "solid", motion: "subtle" }),
  creative: Object.freeze({ density: "comfortable", radius: "soft", material: "glass", motion: "spring" }),
});

function colorHex(color: string | null): string | null {
  if (!color || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)) return null;
  return (color.length === 4
    ? "#" + Array.from(color.slice(1), (channel) => channel.repeat(2)).join("")
    : color).toLowerCase();
}

function onBrandColor(hex: string) {
  const luma = [0.2126, 0.7152, 0.0722].reduce((total, coefficient, index) => {
    const channel = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return total + coefficient * (channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  return (luma + 0.05) / 0.05 > 1.05 / (luma + 0.05) ? "#000000" : "#ffffff";
}

/** 不读 DOM 或存储，SSR 与客户端在同一配置下产生相同标记。 */
export function resolveSindreTheme(
  options: SindreThemeOptions = {},
  parent?: ResolvedSindreTheme,
): ResolvedSindreTheme {
  const theme = options.theme ?? parent?.theme ?? "modern";
  const inherited = options.theme === undefined ? parent : undefined;
  const axes = inherited ?? sindreThemePresets[theme];
  const brandColor = colorHex(options.brandColor === undefined ? inherited?.brandColor ?? null : options.brandColor);
  return {
    theme,
    mode: options.mode ?? parent?.mode ?? "system",
    density: options.density ?? axes.density,
    radius: options.radius ?? axes.radius,
    material: options.material ?? axes.material,
    motion: options.motion ?? axes.motion,
    brandColor,
    onBrandColor: brandColor ? onBrandColor(brandColor) : null,
    fontFamily: options.fontFamily === undefined ? inherited?.fontFamily ?? null : options.fontFamily,
    shadow: options.shadow === undefined ? inherited?.shadow ?? null : options.shadow,
  };
}
