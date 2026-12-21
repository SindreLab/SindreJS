"use client";

import {
  createContext, useContext, useMemo,
  type CSSProperties, type HTMLAttributes, type ReactNode,
} from "react";

import { resolveSindreTheme, type ResolvedSindreTheme, type SindreThemeOptions } from "./tokens.js";
export * from "./tokens.js";

const Theme = createContext<ResolvedSindreTheme | undefined>(undefined);

export interface SindreThemeProviderProps extends SindreThemeOptions, HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** 可选主题范围，不修改 body / html；明暗跟随在 CSS 中完成。 */
export function SindreThemeProvider({
  children, theme, mode, density, radius, material, motion,
  brandColor, fontFamily, shadow, style, ...html
}: SindreThemeProviderProps) {
  const parent = useContext(Theme);
  const value = useMemo(() => resolveSindreTheme(
    { theme, mode, density, radius, material, motion, brandColor, fontFamily, shadow },
    parent,
  ), [theme, mode, density, radius, material, motion, brandColor, fontFamily, shadow, parent]);
  const overrides = {
    ...(value.brandColor && value.onBrandColor ? {
      "--sindre-accent": value.brandColor,
      "--sindre-on-accent": value.onBrandColor,
    } : {}),
    ...(value.fontFamily ? { "--sindre-font-family": value.fontFamily } : {}),
    ...(value.shadow ? { "--sindre-rest-shadow": value.shadow } : {}),
    ...style,
  } as CSSProperties;

  return (
    <Theme.Provider value={value}>
      <div
        {...html}
        data-sindre-theme={value.theme}
        data-sindre-mode={value.mode}
        data-sindre-density={value.density}
        data-sindre-radius={value.radius}
        data-sindre-material={value.material}
        data-sindre-motion-profile={value.motion}
        style={overrides}
      >
        {children}
      </div>
    </Theme.Provider>
  );
}

/** 无 Provider 时返回 undefined；不隐式应用主题。 */
export function useSindreTheme(): ResolvedSindreTheme | undefined {
  return useContext(Theme);
}
