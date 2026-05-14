import { Given } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world.js';
import type { MJDescribeLike } from '../../src/types.js';

Given(
  "Midjourney's FaceSwap for target {string} and source {string} will return image {string}",
  function (this: CustomWorld, _target: string, _source: string, uri: string) {
    const result: MJDescribeLike = {
      id: 'face-swap-id',
      flags: 64,
      uri,
      options: [],
      descriptions: [],
    };
    this.mjClient.enqueueFaceSwapResult(result);
  },
);

Given(
  "Midjourney's FaceSwap for target {string} and source {string} will return null",
  function (this: CustomWorld, _target: string, _source: string) {
    this.mjClient.enqueueFaceSwapNull();
  },
);

Given(
  "Midjourney's FaceSwap for target {string} and source {string} will throw {string}",
  function (this: CustomWorld, _target: string, _source: string, message: string) {
    this.mjClient.enqueueFaceSwapError(new Error(message));
  },
);
