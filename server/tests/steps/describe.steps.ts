import { Given } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world.js';
import type { MJDescribeLike } from '../../src/types.js';

function makeDescribe(uri: string, descriptions: string[]): MJDescribeLike {
  return {
    id: 'describe-id',
    flags: 64,
    uri,
    options: [],
    descriptions,
  };
}

Given(
  "Midjourney's Describe will return descriptions {string}, {string}, {string}, {string} for uri {string}",
  function (
    this: CustomWorld,
    d1: string,
    d2: string,
    d3: string,
    d4: string,
    uri: string,
  ) {
    this.mjClient.enqueueDescribeResult(makeDescribe(uri, [d1, d2, d3, d4]));
  },
);

Given(
  "Midjourney's Describe will return descriptions {string} for uri {string}",
  function (this: CustomWorld, d1: string, uri: string) {
    this.mjClient.enqueueDescribeResult(makeDescribe(uri, [d1]));
  },
);

Given(
  "Midjourney's Describe will return null for uri {string}",
  function (this: CustomWorld, _uri: string) {
    this.mjClient.enqueueDescribeNull();
  },
);

Given(
  "Midjourney's Describe will throw {string} for uri {string}",
  function (this: CustomWorld, message: string, _uri: string) {
    this.mjClient.enqueueDescribeError(new Error(message));
  },
);
