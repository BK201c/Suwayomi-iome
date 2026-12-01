import type { ReactNode } from 'react';
import { Drawer } from 'vaul';

interface BottomSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: string;
    children: ReactNode;
    snapPoints?: (number | string)[];
    transparentOverlay?: boolean;
}

export function BottomSheet({
    open,
    onOpenChange,
    title,
    children,
    snapPoints,
    transparentOverlay = false,
}: BottomSheetProps) {
    return (
        <Drawer.Root open={open} onOpenChange={onOpenChange} snapPoints={snapPoints} noBodyStyles>
            <Drawer.Portal>
                <Drawer.Overlay
                    className={`fixed inset-0 z-40 transition-colors duration-200 ${
                        transparentOverlay ? 'bg-transparent' : 'bg-black/60 backdrop-blur-xs'
                    }`}
                />
                <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] max-w-2xl flex-col rounded-t-[30px] border border-b-0 border-border bg-surface/90 text-fg shadow-2xl backdrop-blur-2xl backdrop-saturate-150 outline-none">
                    <div className="flex shrink-0 flex-col items-center pt-3 pb-2">
                        <div className="h-1 w-10 rounded-full bg-border" />
                        {title && (
                            <Drawer.Title className="mt-3 px-5 text-base font-semibold text-fg">
                                {title}
                            </Drawer.Title>
                        )}
                    </div>
                    <div className="flex-1 overflow-y-auto px-5 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                        {children}
                    </div>
                </Drawer.Content>
            </Drawer.Portal>
        </Drawer.Root>
    );
}
