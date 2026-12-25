import { describe, expect, it, vitest } from 'vitest';

import { HealthStatusLevel } from '@rosen-bridge/health-check';
import { Axios } from '@rosen-clients/rate-limited-axios';

import { DECRED_NATIVE_ASSET } from '../../lib/constants';
import { TestDecredDcrdataAssetHealthCheck } from './testDecred';

describe('DecredDcrdataAssetHealthCheckParam', () => {
  const address = 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf';

  const mockGet = (client: Axios, result: unknown) => {
    return vitest.spyOn(client, 'get').mockResolvedValue({ data: result });
  };

  describe('update', () => {
    /**
     * @target DecredDcrdataAssetHealthCheckParam.update should update DCR amount from integer Insight response
     * @dependencies
     * - axios
     * @scenario
     * - mock GET /insight/api/addr/{address}/balance returning integer atoms
     * - invoke update
     * @expected
     * - updates tokenAmount to the returned bigint and reports HEALTHY status
     */
    it('should update DCR amount from a numeric Insight balance response', async () => {
      const param = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      const spy = mockGet(param.getClient(), 700_000_000);

      await param.update();

      expect(spy).toHaveBeenCalledWith(`/insight/api/addr/${address}/balance`);
      expect(param.getTokenAmount()).toBe(700_000_000n);
      expect(param.getHealthStatus()).toBe(HealthStatusLevel.HEALTHY);
      expect(param.getTitle()).toBe('[Decred] Available DCR Balance');
    });

    /**
     * @target DecredDcrdataAssetHealthCheckParam.update should accept numeric string balance responses
     * @dependencies
     * - axios
     * @scenario
     * - mock GET /insight/api/addr/{address}/balance returning a string integer below warnThreshold
     * @expected
     * - updates tokenAmount and transitions status to UNSTABLE
     */
    it('should parse numeric string balance responses and evaluate thresholds', async () => {
      const param = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      mockGet(param.getClient(), '250000000');

      await param.update();

      expect(param.getTokenAmount()).toBe(250_000_000n);
      expect(param.getHealthStatus()).toBe(HealthStatusLevel.UNSTABLE);
    });

    /**
     * @target DecredDcrdataAssetHealthCheckParam.update should report BROKEN when balance is below criticalThreshold
     * @dependencies
     * - axios
     * @scenario
     * - mock GET /insight/api/addr/{address}/balance returning 0
     * @expected
     * - transitions status to BROKEN
     */
    it('should report BROKEN when balance is below critical threshold', async () => {
      const param = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      mockGet(param.getClient(), 0);

      await param.update();

      expect(param.getTokenAmount()).toBe(0n);
      expect(param.getHealthStatus()).toBe(HealthStatusLevel.BROKEN);
    });

    /**
     * @target DecredDcrdataAssetHealthCheckParam.updateStatus should reject malformed or negative balances
     * @dependencies
     * - axios
     * @scenario
     * - mock negative and non-integer balance responses
     * @expected
     * - rejects with an Error
     */
    it('should reject malformed or negative balance responses', async () => {
      const param = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      mockGet(param.getClient(), -10);
      await expect(param.updateStatus()).rejects.toThrow();

      mockGet(param.getClient(), 'not-a-number');
      await expect(param.updateStatus()).rejects.toThrow();
    });

    /**
     * @target DecredDcrdataAssetHealthCheckParam.updateStatus should propagate HTTP client errors
     * @dependencies
     * - axios
     * @scenario
     * - mock axios.get rejecting with a network error
     * @expected
     * - updateStatus rejects with the same error
     */
    it('should propagate HTTP request errors', async () => {
      const param = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      vitest
        .spyOn(param.getClient(), 'get')
        .mockRejectedValue(new Error('network timeout'));

      await expect(param.updateStatus()).rejects.toThrow('network timeout');
    });

    /**
     * @target DecredDcrdataAssetHealthCheckParam should configure a default HTTP timeout and allow overriding it
     * @dependencies
     * - axios
     * @scenario
     * - instantiate with default timeout and with a custom timeout value
     * @expected
     * - sets client.defaults.timeout to 15000 by default and to the custom value when provided
     */
    it('should configure default and custom HTTP request timeouts', () => {
      const defaultParam = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
      );
      expect(defaultParam.getClient().defaults.timeout).toBe(15_000);

      const customParam = new TestDecredDcrdataAssetHealthCheck(
        DECRED_NATIVE_ASSET,
        address,
        500_000_000n,
        100_000_000n,
        'https://data.dcr.pw',
        8,
        5_000,
      );
      expect(customParam.getClient().defaults.timeout).toBe(5_000);
    });
  });
});
