import {
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { loadConfig } from '../config';

export const CURRENCIES = ['EUR', 'USD', 'GBP'] as const;

/**
 * At most 2 decimals. class-validator's own `maxDecimalPlaces` option throws a
 * TypeError (so a 500) on numbers printed in exponent form such as 1e-7, which
 * a client can send. toFixed(2) round-trips exactly for every valid amount
 * (49.99) and changes the value for every invalid one (10.123, 1e-7).
 */
const MaxTwoDecimals = () =>
  ValidateBy({
    name: 'maxTwoDecimals',
    validator: {
      validate: (value: unknown) => typeof value === 'number' && Number(value.toFixed(2)) === value,
      defaultMessage: () => 'amount must have at most 2 decimal places',
    },
  });

// class-validator runs the decorators bottom-up: the first message is the one at the bottom.
export class StoreOrderDto {
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'order_id must only contain letters, digits, "-" and "_"' })
  @Length(1, 64)
  @IsString()
  order_id!: string;

  // No type conversion anywhere: "12", "1e3", true, null and [100] are not numbers.
  @MaxTwoDecimals()
  @Max(loadConfig().maxAmount)
  @IsPositive()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  amount!: number;

  // ValidateIf instead of IsOptional: an explicit null is rejected, only absence means "EUR".
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(CURRENCIES)
  currency?: (typeof CURRENCIES)[number];

  @MaxLength(120)
  @IsString()
  @IsOptional()
  customer?: string | null;
}
