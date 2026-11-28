import AsyncStorage from "@react-native-async-storage/async-storage";
import { RobleApiClient } from "roble-client";
import { RobleConfig } from "./robleConfig";

export class RobleClient {
  static readonly instance = new RobleApiClient({
    baseUrl: RobleConfig.baseUrl,
    contractId: RobleConfig.contractId,
    storage: AsyncStorage,
  });
}