import type { CSSProperties } from 'react';

const emptyStyle: CSSProperties = {};
export const applyStyles = (isActive: boolean, styling: CSSProperties): CSSProperties =>
    isActive ? styling : emptyStyle;

export const applyCSS = (isActive: boolean, styling: CSSProperties): CSSProperties => (isActive ? styling : emptyStyle);
