import { UnprocessableEntityException, ValidationError, ValidationPipe } from '@nestjs/common';

function collect(errors: ValidationError[], prefix: string, out: Record<string, string[]>): void {
  for (const error of errors) {
    const field = prefix ? `${prefix}.${error.property}` : error.property;
    if (error.constraints) out[field] = Object.values(error.constraints);
    if (error.children?.length) collect(error.children, field, out);
  }
}

/** Validation errors become 422 {"message", "errors": {field: [messages]}}. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true, // unknown fields are dropped, never stored
    transform: true, // build the DTO instance, with no implicit type conversion
    transformOptions: { enableImplicitConversion: false },
    stopAtFirstError: false,
    exceptionFactory: (validationErrors) => {
      const errors: Record<string, string[]> = {};
      collect(validationErrors, '', errors);
      const first = Object.values(errors)[0]?.[0] ?? 'The given data was invalid.';
      return new UnprocessableEntityException({ message: first, errors });
    },
  });
}
