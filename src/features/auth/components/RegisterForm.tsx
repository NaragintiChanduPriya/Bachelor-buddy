import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { isApiError } from '@/lib/api/ApiError'
import { registerSchema, type RegisterValues } from '../schema'
import { useRegister } from '../hooks/useAuth'

export interface RegisterFormProps {
  onSuccess: () => void
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const registerUser = useRegister()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })

  const onSubmit = (values: RegisterValues) => {
    registerUser.mutate(
      {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        age: values.age,
        occupation: values.occupation.trim(),
      },
      { onSuccess },
    )
  }

  const serverError = registerUser.isError
    ? isApiError(registerUser.error)
      ? registerUser.error.message
      : 'We could not create your account. Please try again.'
    : null

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field label="Name" error={errors.name?.message}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            autoComplete="name"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            {...register('name')}
          />
        )}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="email"
            autoComplete="email"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            {...register('email')}
          />
        )}
      </Field>
      <Field
        label="Password"
        hint="At least 8 characters, with a letter and a number."
        error={errors.password?.message}
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            {...register('password')}
          />
        )}
      </Field>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <Field label="Age" error={errors.age?.message}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="number"
              inputMode="numeric"
              min={16}
              max={100}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              {...register('age', { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field label="What do you do?" error={errors.occupation?.message}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              autoComplete="organization-title"
              placeholder="Software Engineer"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              {...register('occupation')}
            />
          )}
        </Field>
      </div>
      {serverError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {serverError}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={registerUser.isPending}>
        {registerUser.isPending ? 'Creating your account…' : 'Create account'}
      </Button>
    </form>
  )
}
