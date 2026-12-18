import { useState } from "react";
import {
  useForm,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
  type SubmitHandler,
} from "react-hook-form";
import { errorMessage } from "./mutations";

// Ошибка запроса не должна делать корректно заполненные поля невалидными.
export function useLiveForm<T extends FieldValues>(
  options: UseFormProps<T>,
): UseFormReturn<T> & {
  submit: (
    handler: SubmitHandler<T>,
  ) => ReturnType<UseFormReturn<T>["handleSubmit"]>;
  submitError: string;
  setSubmitError: (message: string) => void;
} {
  const form = useForm<T>({ ...options, mode: "onChange" });
  const [submitError, setSubmitError] = useState("");
  const submit = (handler: SubmitHandler<T>) =>
    form.handleSubmit(async (values, event) => {
      setSubmitError("");
      try {
        await handler(values, event);
      } catch (error) {
        setSubmitError(errorMessage(error));
      }
    });
  return { ...form, submit, submitError, setSubmitError };
}
