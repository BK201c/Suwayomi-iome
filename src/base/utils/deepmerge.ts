function isPlainObject(item: unknown): item is Record<string, any> {
    return Boolean(item && typeof item === 'object' && !Array.isArray(item));
}

export default function deepmerge<T>(target: T, source: unknown): T {
    if (!isPlainObject(target) || !isPlainObject(source)) {
        return (source ?? target) as T;
    }

    const output: Record<string, any> = { ...target };
    for (const key of Object.keys(source)) {
        const val = source[key];
        if (isPlainObject(val) && isPlainObject(target[key])) {
            output[key] = deepmerge(target[key], val);
        } else {
            output[key] = val;
        }
    }
    return output as T;
}
