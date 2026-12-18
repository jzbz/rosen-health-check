import { DecredDcrdataAssetHealthCheckParam } from '../../lib/decred/dcrdata';

export class TestDecredDcrdataAssetHealthCheck extends DecredDcrdataAssetHealthCheckParam {
  /**
   * @returns protected token amount
   */
  getTokenAmount = () => {
    return this.tokenAmount;
  };

  /**
   * @returns the axios client
   */
  getClient = () => this.client;
}
