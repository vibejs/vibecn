---
title: Form
description: Build validated forms with VibeForm and the Field components.
---

<Example name="form-demo" />

## Installation

<Installation />

[VibeForm](https://github.com/vibejs/vibeform) holds the values, runs the validators and submits the form. These components connect its fields to [Field](/docs/components/field), so that every label, description and error belongs to its control.

## Usage

Create the form with `useForm()` and one `useField()` for each control. Bind `control` to the control and `v-model` to the value of the field.

```vibe
<script setup lang="ts">
import { useField, useForm } from '@usevibejs/form';
import Button from '@/components/ui/Button.vibe';
import FormField from '@/components/ui/FormField.vibe';
import Input from '@/components/ui/Input.vibe';

const form = useForm({
  defaultValues: { email: '' },
  onSubmit: ({ value }) => console.log(value.email),
});
const email = useField(form, 'email', {
  validators: {
    onSubmit: ({ value }) => (value.includes('@') ? undefined : 'Enter an email address.'),
  },
});
</script>

<template>
  <form novalidate @submit="form.submit">
    <FormField :field="email" label="Email" description="We send the receipt here." v-slot="{ control }">
      <Input v-bind="control" v-model="email.value" type="email" autocomplete="email" @blur="email.handleBlur" />
    </FormField>
    <Button type="submit" :disabled="form.isSubmitting">Send</Button>
  </form>
</template>
```

- An `onSubmit` validator shows its message after a submit and removes it when the value is corrected. Use `onBlur` to check a value when the user leaves the control.
- With `novalidate` the messages of the browser do not appear before yours.
- For a `Select` or a `Combobox`, bind `control` to the part that takes the focus, such as `SelectTrigger`.
- Compose a `Field` yourself when the control stands before its label, as the checkbox in the example does.

## Examples

### Error summary

`FormErrorSummary` lists the messages of a form in one place, together with those that belong to no single field. Give it the focus after a failed submit, so that a screen reader reads it.

<Example name="form-summary" />

### Custom layouts

`FormField` is built on `useFormControl()` from `lib/form.ts`. Call it during setup when you need another layout: it returns the `ids` of the control, the description and the error, the `inputProps` to bind to the control, and the `errors` for `FieldError`.

```ts
const { ids, inputProps, errors } = useFormControl(email, { required: true, described: true });
```

## API Reference

| Component          | Prop          | Type                       | Default |
| ------------------ | ------------- | -------------------------- | ------- |
| `FormField`        | `field`       | the result of `useField()` |         |
| `FormField`        | `label`       | `string`                   |         |
| `FormField`        | `description` | `string`                   |         |
| `FormField`        | `required`    | `boolean`                  | `false` |
| `FormErrorSummary` | `messages`    | `readonly string[]`        | `[]`    |

`FormField` passes `control` to its slot: `id`, `name`, `aria-invalid`, `aria-describedby` and `aria-required`. The slot of `FormErrorSummary` replaces its heading, and `focus()` moves the focus to it. Both accept `class`.

`required` marks the field for people and assistive technology. The validators of the form check the value.

## Accessibility

- After a failed submit, move the focus to the first invalid control with `focusFirstInvalid()` or to a `FormErrorSummary`. Both examples wait with `nextTick()` until the errors are rendered.
- `aria-describedby` names the description and, while there is one, the error.
- Errors have `role="alert"`, so screen readers announce them when they appear.
