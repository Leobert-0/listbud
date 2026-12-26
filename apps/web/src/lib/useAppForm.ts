import { zodResolver } from "@hookform/resolvers/zod";
import type { ErrorKey } from "@listbud/i18n";
import { useEffect } from "react";
import {
  type DefaultValues,
  type FieldErrors,
  type FieldValues,
  get,
  type Path,
  type PathValue,
  useForm,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

type Options<Input extends FieldValues, Output> = {
  /** Its messages are translation keys. */
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input>;
  /** Gets the focus when the form opens. Leave it out when the form starts with a choice. */
  firstField?: Path<Input>;
};

/**
 * A field is checked when the person leaves it after typing, and all of them on save.
 * An empty field that was only passed through does not complain.
 */
export function useAppForm<Input extends FieldValues, Output>({
  schema,
  defaultValues,
  firstField,
}: Options<Input, Output>) {
  const { t } = useTranslation(["common", "errors"]);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    mode: "onSubmit",
    defaultValues,
    shouldFocusError: false,
  });
  const { setFocus, setValue, register, trigger } = form;
  const { errors, dirtyFields } = form.formState;

  useEffect(() => {
    if (firstField) setFocus(firstField);
  }, [setFocus, firstField]);

  return {
    ...form,
    handleSubmit: (onValid: Parameters<typeof form.handleSubmit>[0]) => form.handleSubmit(onValid, focusFirstError),
    /** For a control that is not an Input. Put it in an element with data-field={name}. */
    set: <Name extends Path<Input>>(name: Name, value: PathValue<Input, Name>) =>
      setValue(name, value, { shouldDirty: true, shouldValidate: get(errors, name) !== undefined }),
    /** Spread on an Input. */
    text: (name: Path<Input>) =>
      register(name, {
        onBlur: () => {
          if (get(dirtyFields, name)) void trigger(name);
        },
      }),
    /** For the `error` of a Field. */
    errorOf: (name: Path<Input>): string | undefined => {
      const error = get(errors, name) as { message?: ErrorKey } | undefined;
      return error?.message && t(error.message);
    },
  };
}

/** The first one on the screen, which is not always the first that was registered. */
function focusFirstError(errors: FieldErrors, event?: { target?: unknown }): void {
  if (!(event?.target instanceof HTMLFormElement)) return;
  // In a row of a table the fields are beside the form element, because a form cannot be around a row.
  const area = event.target.closest("tr") ?? event.target;
  const fields = area.querySelectorAll<HTMLElement>("[data-field], input[name], textarea[name]");
  const field = [...fields].find((element) => get(errors, element.dataset.field ?? element.getAttribute("name") ?? ""));
  const control = field?.dataset.field ? field.querySelector<HTMLElement>("input, button") : field;
  control?.focus({ preventScroll: true });
  // The middle, because the bars at the top and the bottom cover the edges.
  control?.scrollIntoView?.({ block: "center" });
}

export type AppForm<Input extends FieldValues, Output> = ReturnType<typeof useAppForm<Input, Output>>;
