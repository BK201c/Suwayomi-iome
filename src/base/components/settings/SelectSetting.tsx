import type { MessageDescriptor } from '@/i18n/index.ts';

export interface SelectSettingValueDisplayInfo {
    text: MessageDescriptor;
    description?: MessageDescriptor;
    disclaimer?: MessageDescriptor;
}

export type SelectSettingValue<T = string | number | boolean> = [T, SelectSettingValueDisplayInfo];
