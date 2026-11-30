// Benchmark of POST /api/poc/orders.
//
//   k6 run benchmark/orders.k6.js
//   k6 run -e BASE_URL=http://127.0.0.1:8000 -e STAGE_DURATION=20s benchmark/orders.k6.js
//
// Traffic mix: 45% priority orders, 45% standard orders, 10% invalid amounts.
// 201 and 422 are expected statuses; anything else counts as a failure.
// To compare stacks, keep the mix, the stages and the thresholds identical.

import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8000';
const STAGE_DURATION = __ENV.STAGE_DURATION || '15s';
const STAGES = [10, 50, 100];

http.setResponseCallback(http.expectedStatuses(201, 422));

const scenarios = {};
STAGES.forEach((vus, index) => {
    scenarios[`vus_${vus}`] = {
        executor: 'constant-vus',
        vus,
        duration: STAGE_DURATION,
        // Sequential stages: each one starts after the previous one ended.
        startTime: `${index * (parseInt(STAGE_DURATION, 10) + 5)}s`,
        tags: { stage: `${vus}vus` },
    };
});

export const options = {
    scenarios,
    thresholds: {
        // Budgets are starting points, not a definition of "good".
        'http_req_duration{expected_response:true}': ['p(95)<300'],
        http_req_failed: ['rate<0.01'],
        checks: ['rate>0.99'],
        'http_req_duration{stage:10vus}': ['p(95)<300'],
        'http_req_duration{stage:50vus}': ['p(95)<300'],
        'http_req_duration{stage:100vus}': ['p(95)<300'],
    },
    summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

export default function () {
    const roll = Math.random();
    let amount;
    let expected;

    if (roll < 0.45) {
        amount = 1000 + Math.floor(Math.random() * 9000);
        expected = 201;
    } else if (roll < 0.9) {
        amount = 1 + Math.floor(Math.random() * 999);
        expected = 201;
    } else {
        amount = -1 * (1 + Math.floor(Math.random() * 100));
        expected = 422;
    }

    const body = JSON.stringify({
        order_id: `BENCH-${__VU}-${__ITER}`,
        amount,
        currency: 'EUR',
        customer: 'benchmark',
    });

    const res = http.post(`${BASE_URL}/api/poc/orders`, body, { headers });

    check(res, {
        [`status is ${expected}`]: (r) => r.status === expected,
    });
}
