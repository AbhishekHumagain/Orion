import { MutationCache, QueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { apiErrorMessage } from "./apiError";

/**
 * The app's one query client. A module rather than something created inside the
 * provider, because code outside React needs it too: signing out has to empty it.
 */
export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    // A safety net, not the main path: a mutation that handles its own failure keeps
    // doing so. This catches the ones that don't, so no save can fail without a word.
    onError: (error, _variables, _context, mutation) => {
      if (mutation.options.onError) return;
      toast.error(apiErrorMessage(error));
    },
  }),
  defaultOptions: {
    queries: {
      staleTime:          1000 * 60 * 5, // 5 minutes
      gcTime:             1000 * 60 * 10,
      retry:              1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});
