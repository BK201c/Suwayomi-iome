import type { NavigateFunction, NavigateOptions, To } from 'react-router-dom';

let navigateFn: NavigateFunction | null = null;

export const ReactRouter = {
    setNavigate(fn: NavigateFunction) {
        navigateFn = fn;
    },
    navigate(to: To, options?: NavigateOptions) {
        if (navigateFn) {
            navigateFn(to, options);
            return;
        }
        if (typeof to === 'string') {
            window.location.assign(to);
        }
    },
};
