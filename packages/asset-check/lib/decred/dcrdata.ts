import axios, { Axios } from '@rosen-clients/rate-limited-axios';

import { AbstractAssetHealthCheckParam } from '../abstract';
import { DECRED_NATIVE_ASSET } from '../constants';

export class DecredDcrdataAssetHealthCheckParam extends AbstractAssetHealthCheckParam {
  protected client: Axios;

  /**
   * creates a Decred dcrdata Insight asset health check parameter
   * @param assetName display name of the asset (e.g., 'DCR')
   * @param address Decred address to monitor
   * @param warnThreshold warning threshold in atoms
   * @param criticalThreshold critical threshold in atoms
   * @param dcrdataUrl base URL of the dcrdata or compatible explorer API
   * @param assetDecimal number of decimal places (default 8 for DCR)
   */
  constructor(
    assetName: string,
    address: string,
    warnThreshold: bigint,
    criticalThreshold: bigint,
    dcrdataUrl: string,
    assetDecimal = 8,
  ) {
    super(
      'Decred',
      DECRED_NATIVE_ASSET,
      assetName.toUpperCase(),
      address,
      warnThreshold,
      criticalThreshold,
      assetDecimal,
    );
    this.client = axios.create({
      baseURL: dcrdataUrl,
    });
  }

  /**
   * updates health status by querying the Insight total unspent balance endpoint (atoms,
   * including >=1-confirmation main-chain outputs on the monitored address)
   */
  updateStatus = async () => {
    const response = await this.client.get<number | string>(
      `/insight/api/addr/${this.address}/balance`,
    );
    const rawBalance = response.data;
    if (
      typeof rawBalance === 'number' &&
      (!Number.isSafeInteger(rawBalance) || rawBalance < 0)
    ) {
      throw new Error(`Invalid Decred balance response: ${rawBalance}`);
    }
    if (typeof rawBalance === 'string' && !/^\d+$/.test(rawBalance.trim())) {
      throw new Error(`Invalid Decred balance response: ${rawBalance}`);
    }
    if (typeof rawBalance !== 'number' && typeof rawBalance !== 'string') {
      throw new Error(
        `Unexpected Decred balance response type: ${typeof rawBalance}`,
      );
    }
    this.tokenAmount = BigInt(
      typeof rawBalance === 'string' ? rawBalance.trim() : rawBalance,
    );
  };
}
