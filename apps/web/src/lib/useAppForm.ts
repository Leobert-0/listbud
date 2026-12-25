import { zodResolver } from "@hookform/resolvers/zod";
import type { ErrorKey } from "@listbud/i18n";
import { useEffect } from "react";
import { type DefaultValues, type FieldValues, get, type Path, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

type Options<Input extends FieldValues, Output> = {
  /** Its messages are translation keys. */
  schema: z.ZodType<Output, Input>;
  defaultValues: DefaultValues<Input>;
  /** Gets the focus when the form opens. */
  firstField: Path<Input>;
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
  const form = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), mode: "onSubmit", defaultValues });
  const { setFocus, register, trigger } = form;
  const { errors, dirtyFields } = form.formState;

  useEffect(() => setFocus(firstField), [setFocus, firstField]);

  return {
    ...form,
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
