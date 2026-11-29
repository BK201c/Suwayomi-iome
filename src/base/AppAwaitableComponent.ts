import type { ComponentType } from 'react';
import { create } from 'zustand';

export interface ConfirmationActionButton {
    title?: string;
    show?: boolean;
    contain?: boolean;
    link?: string;
}

export interface ConfirmationOptions {
    title: string;
    message: string;
    actions?: {
        confirm?: ConfirmationActionButton;
        cancel?: ConfirmationActionButton;
        extra?: ConfirmationActionButton;
        autoFocus?: 'confirm' | 'cancel' | 'extra';
    };
    onExtra?: () => void;
}

interface PendingConfirmation {
    kind: 'confirm';
    id: string;
    options: ConfirmationOptions;
    resolve: () => void;
    reject: (reason?: unknown) => void;
}

interface PendingComponentModal {
    kind: 'component';
    id: string;
    Component: ComponentType<any>;
    props: Record<string, unknown>;
    resolve: (value: any) => void;
    reject: (reason?: unknown) => void;
}

export type PendingModal = PendingConfirmation | PendingComponentModal;

interface ModalQueueState {
    modals: PendingModal[];
    push: (modal: PendingModal) => void;
    remove: (id: string) => void;
}

export const useModalQueueStore = create<ModalQueueState>((set) => ({
    modals: [],
    push: (modal) => set((s) => ({ modals: [...s.modals.filter((m) => m.id !== modal.id), modal] })),
    remove: (id) => set((s) => ({ modals: s.modals.filter((m) => m.id !== id) })),
}));

export const Confirmation = {
    show: (options: ConfirmationOptions, meta?: { id?: string }): Promise<void> =>
        new Promise<void>((resolve, reject) => {
            const id = meta?.id ?? `confirm-${Date.now()}-${Math.random()}`;
            useModalQueueStore.getState().push({
                kind: 'confirm',
                id,
                options,
                resolve,
                reject,
            });
        }),
};

export const AwaitableComponent = {
    show: <TProps extends Record<string, any>, TResult = any>(
        Component: ComponentType<TProps>,
        props: Omit<TProps, 'isVisible' | 'onExit' | 'onSubmit'>,
        meta?: { id?: string },
    ): Promise<TResult> =>
        new Promise<TResult>((resolve, reject) => {
            const id = meta?.id ?? `modal-${Date.now()}-${Math.random()}`;
            useModalQueueStore.getState().push({
                kind: 'component',
                id,
                Component,
                props,
                resolve,
                reject,
            });
        }),
};
