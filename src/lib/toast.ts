// Toasts for code in the startup bundle (e.g. MovieCard on the home page).
// `sonner` and its Toaster load on demand, so the toast library stays out of
// the initial JavaScript. Lazily loaded pages may keep importing "sonner".

type Sonner = typeof import("sonner");
let sonner: Promise<Sonner> | undefined;
const loadSonner = () => (sonner ??= import("sonner"));

export const toast = {
  success: (message: string) => void loadSonner().then((m) => m.toast.success(message)),
  error: (message: string) => void loadSonner().then((m) => m.toast.error(message)),
};
