import * as React from "react";
import {
  Controller,
  useFormContext,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type UseFormStateReturn,
} from "react-hook-form";
import { cn } from "@/lib/utils";
import { Label } from "@radix-ui/react-label";

const Form = ({ ...props }: React.FormHTMLAttributes<HTMLFormElement>) => (
  <form {...props} />
);
Form.displayName = "Form";

interface FormFieldContextValue {
  name: string;
}

const FormFieldContext = React.createContext<FormFieldContextValue>({
  name: "",
});

interface FormItemContextValue {
  id: string;
}

const FormItemContext = React.createContext<FormItemContextValue>({
  id: "",
});

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  const { register } = useFormContext();

  const registered = register(fieldContext.name);

  return {
    name: fieldContext.name,
    id: itemContext.id,
    formItemId: itemContext.id,
    onChange: registered.onChange,
    onBlur: registered.onBlur,
    ref: registered.ref,
  };
};

interface FormFieldProps<TFieldValues extends FieldValues> {
  name: FieldPath<TFieldValues>;
  render: (props: {
    field: ControllerRenderProps<TFieldValues>;
    fieldState: ControllerFieldState;
    formState: UseFormStateReturn<TFieldValues>;
  }) => React.ReactElement;
}

function FormField<TFieldValues extends FieldValues>({
  name,
  render,
}: FormFieldProps<TFieldValues>) {
  return (
    <FormFieldContext.Provider value={{ name }}>
      <FormItemContext.Provider value={{ id: React.useId() }}>
        <Controller<TFieldValues> name={name} render={render} />
      </FormItemContext.Provider>
    </FormFieldContext.Provider>
  );
}
FormField.displayName = "FormField";

const FormItem = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const id = React.useId();
  return (
    <FormItemContext.Provider value={{ id }}>
      <div id={id} className={cn("space-y-2", className)} {...props} />
    </FormItemContext.Provider>
  );
};
FormItem.displayName = "FormItem";

const FormLabel = React.forwardRef<
  React.ElementRef<typeof Label>,
  React.ComponentPropsWithoutRef<typeof Label>
>(({ className, ...props }, ref) => (
  <Label
    ref={ref}
    className={cn(
      "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
      className,
    )}
    {...props}
  />
));
FormLabel.displayName = "FormLabel";

const FormControl = ({
  name,
  render,
}: {
  name: FieldPath<FieldValues>;
  render: (props: {
    field: ControllerRenderProps<FieldValues>;
    fieldState: ControllerFieldState;
    formState: UseFormStateReturn<FieldValues>;
  }) => React.ReactElement;
}) => <Controller name={name} render={render} />;
FormControl.displayName = "FormControl";

const FormDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("text-sm text-default-500", className)} {...props} />
);
FormDescription.displayName = "FormDescription";

const FormError = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("text-sm font-medium text-danger", className)} {...props} />
);
FormError.displayName = "FormError";

export { useFormField, FormField, FormItem, FormLabel, FormControl, FormDescription, FormError };
