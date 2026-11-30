package area.poc;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Strict validation of the order body, done by hand on the parsed JSON tree.
 *
 * Nothing is converted: "12" is a string, not a number, whatever Jackson would do with a bound
 * object. Amounts stay BigDecimal, so the two-decimal rule is exact.
 */
@Component
public class OrderRequestValidator {

    private static final Pattern ORDER_ID = Pattern.compile("[A-Za-z0-9_-]+");
    private static final Set<String> CURRENCIES = Set.of("EUR", "USD", "GBP");

    private final BigDecimal maxAmount;

    public OrderRequestValidator(PocProperties properties) {
        this.maxAmount = properties.maxAmount();
    }

    /** Validated trigger data, or the errors by field. Unknown fields are dropped. */
    public record Result(Map<String, Object> trigger, Map<String, List<String>> errors) {
    }

    public Result validate(JsonNode body) {
        Map<String, List<String>> errors = new LinkedHashMap<>();
        Map<String, Object> trigger = new LinkedHashMap<>();
        // A body that is not an object is handled as an empty one: every required field is missing.
        JsonNode root = body.isObject() ? body : null;

        String orderId = orderId(field(root, "order_id"), errors);
        BigDecimal amount = amount(field(root, "amount"), errors);
        String currency = currency(field(root, "currency"), errors);
        Object customer = customer(field(root, "customer"), errors);

        trigger.put("order_id", orderId);
        trigger.put("amount", amount);
        trigger.put("currency", currency);
        trigger.put("customer", customer);
        return new Result(trigger, errors);
    }

    private static JsonNode field(JsonNode root, String name) {
        return root == null ? null : root.get(name);
    }

    private static String orderId(JsonNode node, Map<String, List<String>> errors) {
        if (node == null || node.isNull()) {
            return fail(errors, "order_id", "The order id field is required.");
        }
        if (!node.isTextual()) {
            return fail(errors, "order_id", "The order id field must be a string.");
        }
        String value = node.textValue();
        if (value.isEmpty()) {
            return fail(errors, "order_id", "The order id field is required.");
        }
        if (value.length() > 64) {
            return fail(errors, "order_id", "The order id field must not be greater than 64 characters.");
        }
        if (!ORDER_ID.matcher(value).matches()) {
            return fail(errors, "order_id", "The order id field format is invalid.");
        }
        return value;
    }

    private BigDecimal amount(JsonNode node, Map<String, List<String>> errors) {
        if (node == null || node.isNull()) {
            fail(errors, "amount", "The amount field is required.");
            return null;
        }
        // Only a JSON number counts: strings, booleans, arrays and objects are rejected.
        if (!node.isNumber()) {
            fail(errors, "amount", "The amount field must be a JSON number.");
            return null;
        }
        BigDecimal value = node.decimalValue();
        if (value.signum() <= 0) {
            fail(errors, "amount", "The amount field must be greater than 0.");
            return null;
        }
        // Magnitude check before any comparison: 1e999999999 must not cost anything.
        if (value.precision() - value.scale() > 15 || value.compareTo(maxAmount) > 0) {
            fail(errors, "amount", "The amount field must not be greater than " + maxAmount.toPlainString() + ".");
            return null;
        }
        if (value.stripTrailingZeros().scale() > 2) {
            fail(errors, "amount", "The amount field must have at most 2 decimal places.");
            return null;
        }
        return value;
    }

    private static String currency(JsonNode node, Map<String, List<String>> errors) {
        if (node == null) {
            return "EUR";
        }
        if (!node.isTextual()) {
            return fail(errors, "currency", "The currency field must be a string.");
        }
        if (!CURRENCIES.contains(node.textValue())) {
            return fail(errors, "currency", "The selected currency is invalid.");
        }
        return node.textValue();
    }

    private static Object customer(JsonNode node, Map<String, List<String>> errors) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isTextual()) {
            return fail(errors, "customer", "The customer field must be a string.");
        }
        String value = node.textValue();
        if (value.codePointCount(0, value.length()) > 120) {
            return fail(errors, "customer", "The customer field must not be greater than 120 characters.");
        }
        return value;
    }

    private static String fail(Map<String, List<String>> errors, String field, String message) {
        errors.computeIfAbsent(field, k -> new ArrayList<>()).add(message);
        return null;
    }
}
