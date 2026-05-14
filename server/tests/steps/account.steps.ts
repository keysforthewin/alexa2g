import { Given } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world.js';
import type { MJInfoLike, MJSettingsLike } from '../../src/types.js';

Given(
  "Midjourney's Info will return subscription {string}, fast time {string}, running jobs {string}",
  function (
    this: CustomWorld,
    subscription: string,
    fastTimeRemaining: string,
    runningJobs: string,
  ) {
    const result: MJInfoLike = {
      subscription,
      jobMode: 'Fast',
      visibilityMode: 'Public',
      fastTimeRemaining,
      lifetimeUsage: '0',
      relaxedUsage: '0',
      queuedJobsFast: '0',
      queuedJobsRelax: '0',
      runningJobs,
    };
    this.mjClient.enqueueInfoResult(result);
  },
);

Given("Midjourney's Info will return null", function (this: CustomWorld) {
  this.mjClient.enqueueInfoNull();
});

Given(
  "Midjourney's Info will throw {string}",
  function (this: CustomWorld, message: string) {
    this.mjClient.enqueueInfoError(new Error(message));
  },
);

Given(
  "Midjourney's Settings will return content {string}",
  function (this: CustomWorld, content: string) {
    const result: MJSettingsLike = {
      content,
      id: 'settings-id',
      flags: 64,
      options: [],
    };
    this.mjClient.enqueueSettingsResult(result);
  },
);

Given("Midjourney's Settings will return null", function (this: CustomWorld) {
  this.mjClient.enqueueSettingsNull();
});

Given("Midjourney's Reset will succeed", function (this: CustomWorld) {
  this.mjClient.enqueueResetSuccess();
});

Given(
  "Midjourney's Reset will throw {string}",
  function (this: CustomWorld, message: string) {
    this.mjClient.enqueueResetError(new Error(message));
  },
);

Given("Midjourney's Fast will succeed", function (this: CustomWorld) {
  this.mjClient.enqueueFastSuccess();
});

Given("Midjourney's Relax will succeed", function (this: CustomWorld) {
  this.mjClient.enqueueRelaxSuccess();
});

Given(
  "Midjourney's SwitchRemix will return {string}",
  function (this: CustomWorld, mode: string) {
    this.mjClient.enqueueSwitchRemixResult(mode);
  },
);

Given("Midjourney's SwitchRemix will return null", function (this: CustomWorld) {
  this.mjClient.enqueueSwitchRemixNull();
});
