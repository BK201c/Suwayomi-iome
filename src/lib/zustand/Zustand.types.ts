import type { StateCreator as ZustandStateCreator } from 'zustand';
import 'zustand/middleware';
import 'zustand/middleware/immer';

export type StateCreator<T> = ZustandStateCreator<T, [['zustand/devtools', never], ['zustand/immer', never]], [], T>;

export type SliceCreator<T> = (
    actionNameCreator: (...names: string[]) => string,
    ...args: Parameters<StateCreator<T>>
) => T;
