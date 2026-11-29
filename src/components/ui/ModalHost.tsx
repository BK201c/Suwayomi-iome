import { useEffect, useRef } from 'react';
import { useModalQueueStore, type PendingModal } from '@/base/AppAwaitableComponent.ts';
import { t } from '@/i18n/index.ts';

function NativeModalItem({ modal }: { modal: PendingModal }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const remove = useModalQueueStore((s) => s.remove);
    const settledRef = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (!dialog.open) {
            dialog.setAttribute('closedby', 'any');
            dialog.showModal();
        }

        // Progressive fallback for browsers without native `closedby` (e.g. Safari)
        let cleanupOutside: (() => void) | undefined;
        if (!('closedBy' in HTMLDialogElement.prototype)) {
            let pressedOutside = false;
            const outside = (e: PointerEvent) => {
                const r = dialog.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            const onDown = (e: PointerEvent) => {
                pressedOutside = outside(e);
            };
            const onUp = (e: PointerEvent) => {
                if (pressedOutside && outside(e)) {
                    dialog.close('');
                }
            };
            dialog.addEventListener('pointerdown', onDown);
            dialog.addEventListener('pointerup', onUp);
            cleanupOutside = () => {
                dialog.removeEventListener('pointerdown', onDown);
                dialog.removeEventListener('pointerup', onUp);
            };
        }

        return () => {
            cleanupOutside?.();
            if (dialog.open) dialog.close();
        };
    }, [modal.id]);

    const settleCancel = () => {
        if (settledRef.current) return;
        settledRef.current = true;
        modal.reject(new Error('Cancelled'));
        remove(modal.id);
    };

    const handleClose = () => {
        const dialog = dialogRef.current;
        const val = dialog?.returnValue ?? '';
        if (dialog) dialog.returnValue = '';

        if (modal.kind === 'confirm') {
            if (val === 'confirm') {
                settledRef.current = true;
                modal.resolve();
                remove(modal.id);
                return;
            }
            if (val === 'extra') {
                settledRef.current = true;
                modal.options.onExtra?.();
                modal.reject(new Error('Extra action'));
                remove(modal.id);
                return;
            }
        }
        settleCancel();
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={`modal-title-${modal.id}`}
            onClose={handleClose}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border bg-surface p-5 text-fg shadow-2xl"
        >
            {modal.kind === 'confirm' ? (
                <div className="space-y-4">
                    <h1 id={`modal-title-${modal.id}`} className="text-base font-semibold text-fg">
                        {modal.options.title}
                    </h1>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
                        {modal.options.message}
                    </p>
                    <form method="dialog" className="flex flex-wrap justify-end gap-2 pt-1">
                        {(modal.options.actions?.cancel?.show ?? true) && (
                            <button
                                type="submit"
                                value="cancel"
                                autoFocus={modal.options.actions?.autoFocus !== 'extra'}
                                className="rounded-xl px-4 py-2 text-sm font-medium text-muted hover:bg-surface-hover hover:text-fg"
                            >
                                {modal.options.actions?.cancel?.title ?? t`Cancel`}
                            </button>
                        )}
                        {modal.options.actions?.extra?.show && (
                            <button
                                type="submit"
                                value="extra"
                                autoFocus={modal.options.actions?.autoFocus === 'extra'}
                                className="rounded-xl bg-surface-elevated px-4 py-2 text-sm font-medium text-fg hover:bg-surface-hover"
                            >
                                {modal.options.actions.extra.title ?? t`More`}
                            </button>
                        )}
                        {(modal.options.actions?.confirm?.show ?? true) && (
                            <button
                                type="submit"
                                value="confirm"
                                className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm hover:brightness-110"
                            >
                                {modal.options.actions?.confirm?.title ?? t`Confirm`}
                            </button>
                        )}
                    </form>
                </div>
            ) : (
                <div>
                    <h1 id={`modal-title-${modal.id}`} className="sr-only">
                        Modal
                    </h1>
                    <modal.Component
                        {...modal.props}
                        isVisible
                        onSubmit={(val: unknown) => {
                            if (settledRef.current) return;
                            settledRef.current = true;
                            modal.resolve(val);
                            remove(modal.id);
                        }}
                        onExit={() => {
                            settleCancel();
                        }}
                    />
                </div>
            )}
        </dialog>
    );
}

export function ModalHost() {
    const modals = useModalQueueStore((s) => s.modals);
    const active = modals[0];
    if (!active) return null;
    return <NativeModalItem key={active.id} modal={active} />;
}
