import { computed, toValue, useId, type MaybeRefOrGetter } from '@usevibejs/ui';
import { controlIds, controlProps, fieldErrorItems } from '@usevibejs/form';

/** The part of a `useField()` result that a control needs. */
export interface FormControlField {
  readonly name: string;
  readonly invalid: boolean;
  readonly messages: readonly string[];
}

/** Ids, control attributes and `FieldError` items for one VibeForm field. */
export function useFormControl(
  field: MaybeRefOrGetter<FormControlField>,
  options?: MaybeRefOrGetter<{ required?: boolean; described?: boolean }>,
) {
  const ids = controlIds(useId());
  return {
    ids,
    inputProps: computed(() => controlProps(toValue(field), ids, toValue(options))),
    errors: computed(() => fieldErrorItems(toValue(field).messages)),
  };
}
