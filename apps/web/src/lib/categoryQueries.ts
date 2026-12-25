import type { Category, Repositories } from "@listbud/data";
import { builtInCategoryIdSchema, type Result } from "@listbud/domain";
import { toast } from "@listbud/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap } from "./queries";

/** A built-in category keeps only what the household changed. A custom one is a record of its own. */
function save(
  { categories }: Repositories,
  { id, kind, icon, hidden, customName }: Category,
): Promise<Result<unknown>> {
  const builtIn = builtInCategoryIdSchema.safeParse(id);
  return builtIn.success
    ? categories.setPreference({ builtInId: builtIn.data, hidden, renamedTo: customName })
    : categories.saveCustom({ id, kind, icon, hidden, name: customName ?? "" });
}

/** Shows the change at once, because a switch must not wait. A failure puts the old list back and says why. */
export function useChangeCategory() {
  const { t } = useTranslation(["common", "errors"]);
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const queryKey = queryKeys.categories.all;
  return useMutation({
    mutationKey: queryKey,
    // One after the other, so that a quick second tap is also the last one saved.
    scope: { id: "categories" },
    mutationFn: async (changed: Category) => unwrap(await save(repositories, changed)),
    onMutate: async (changed) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Category[]>(queryKey, (list) =>
        list?.map((category) => (category.id === changed.id ? changed : category)),
      );
    },
    onError: (error) => toast.error(t(error.messageKey)),
    onSettled: () => {
      // While another change is on its way, the stored list is older than the screen.
      if (queryClient.isMutating({ mutationKey: queryKey }) === 1) return queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useAddCategory() {
  const { categories } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof categories.saveCustom>[0]) =>
      unwrap(await categories.saveCustom(input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}
