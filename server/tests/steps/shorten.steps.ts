import { Given } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world.js';
import type { MJShortenLike } from '../../src/types.js';

Given(
  "Midjourney's Shorten will return prompts {string}, {string}, {string} with description {string}",
  function (
    this: CustomWorld,
    p1: string,
    p2: string,
    p3: string,
    description: string,
  ) {
    const result: MJShortenLike = {
      id: 'shorten-id',
      flags: 64,
      description,
      options: [],
      prompts: [p1, p2, p3],
    };
    this.mjClient.enqueueShortenResult(result);
  },
);

Given("Midjourney's Shorten will return null", function (this: CustomWorld) {
  this.mjClient.enqueueShortenNull();
});

Given(
  "Midjourney's Shorten will throw {string}",
  function (this: CustomWorld, message: string) {
    this.mjClient.enqueueShortenError(new Error(message));
  },
);
