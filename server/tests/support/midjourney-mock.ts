import type {
  MidjourneyClient,
  MJDescribeLike,
  MJInfoLike,
  MJResultLike,
  MJSettingsLike,
  MJShortenLike,
  ProgressHandler,
} from '../../src/types.js';

type CustomArgs = {
  msgId: string;
  customId: string;
  flags: number;
  content?: string;
  loading?: ProgressHandler;
};

type ImagineCall = { method: 'Imagine'; prompt: string };
type CustomCall = { method: 'Custom'; args: CustomArgs };
type DescribeCall = { method: 'Describe'; imgUri: string };
type ShortenCall = { method: 'Shorten'; prompt: string };
type InfoCall = { method: 'Info' };
type SettingsCall = { method: 'Settings' };
type ResetCall = { method: 'Reset' };
type FastCall = { method: 'Fast' };
type RelaxCall = { method: 'Relax' };
type SwitchRemixCall = { method: 'SwitchRemix' };
type FaceSwapCall = { method: 'FaceSwap'; target: string; source: string };
export type MockCall =
  | ImagineCall
  | CustomCall
  | DescribeCall
  | ShortenCall
  | InfoCall
  | SettingsCall
  | ResetCall
  | FastCall
  | RelaxCall
  | SwitchRemixCall
  | FaceSwapCall;

type StagedResponse<T> =
  | { kind: 'result'; value: T }
  | { kind: 'error'; error: unknown }
  | { kind: 'null' };

export type ProgressFrame = [uri: string, progress: string];

type StagedImagine = StagedResponse<MJResultLike> & { progress?: ProgressFrame[] };
type StagedCustom = StagedResponse<MJResultLike> & { progress?: ProgressFrame[] };

export class MockMidjourneyClient implements MidjourneyClient {
  readonly calls: MockCall[] = [];
  private imagineQueue: StagedImagine[] = [];
  private customQueue: StagedCustom[] = [];
  private describeQueue: StagedResponse<MJDescribeLike>[] = [];
  private shortenQueue: StagedResponse<MJShortenLike>[] = [];
  private infoQueue: StagedResponse<MJInfoLike>[] = [];
  private settingsQueue: StagedResponse<MJSettingsLike>[] = [];
  private resetQueue: StagedResponse<void>[] = [];
  private fastQueue: StagedResponse<null>[] = [];
  private relaxQueue: StagedResponse<null>[] = [];
  private switchRemixQueue: StagedResponse<string>[] = [];
  private faceSwapQueue: StagedResponse<MJDescribeLike>[] = [];

  enqueueImagineResult(value: MJResultLike, progress?: ProgressFrame[]): void {
    this.imagineQueue.push({ kind: 'result', value, progress });
  }
  enqueueImagineError(error: unknown, progress?: ProgressFrame[]): void {
    this.imagineQueue.push({ kind: 'error', error, progress });
  }
  enqueueImagineNull(progress?: ProgressFrame[]): void {
    this.imagineQueue.push({ kind: 'null', progress });
  }
  enqueueCustomResult(value: MJResultLike, progress?: ProgressFrame[]): void {
    this.customQueue.push({ kind: 'result', value, progress });
  }
  enqueueCustomError(error: unknown, progress?: ProgressFrame[]): void {
    this.customQueue.push({ kind: 'error', error, progress });
  }

  enqueueDescribeResult(value: MJDescribeLike): void {
    this.describeQueue.push({ kind: 'result', value });
  }
  enqueueDescribeError(error: unknown): void {
    this.describeQueue.push({ kind: 'error', error });
  }
  enqueueDescribeNull(): void {
    this.describeQueue.push({ kind: 'null' });
  }

  enqueueShortenResult(value: MJShortenLike): void {
    this.shortenQueue.push({ kind: 'result', value });
  }
  enqueueShortenError(error: unknown): void {
    this.shortenQueue.push({ kind: 'error', error });
  }
  enqueueShortenNull(): void {
    this.shortenQueue.push({ kind: 'null' });
  }

  enqueueInfoResult(value: MJInfoLike): void {
    this.infoQueue.push({ kind: 'result', value });
  }
  enqueueInfoError(error: unknown): void {
    this.infoQueue.push({ kind: 'error', error });
  }
  enqueueInfoNull(): void {
    this.infoQueue.push({ kind: 'null' });
  }

  enqueueSettingsResult(value: MJSettingsLike): void {
    this.settingsQueue.push({ kind: 'result', value });
  }
  enqueueSettingsError(error: unknown): void {
    this.settingsQueue.push({ kind: 'error', error });
  }
  enqueueSettingsNull(): void {
    this.settingsQueue.push({ kind: 'null' });
  }

  enqueueResetSuccess(): void {
    this.resetQueue.push({ kind: 'result', value: undefined });
  }
  enqueueResetError(error: unknown): void {
    this.resetQueue.push({ kind: 'error', error });
  }

  enqueueFastSuccess(): void {
    this.fastQueue.push({ kind: 'null' });
  }
  enqueueFastError(error: unknown): void {
    this.fastQueue.push({ kind: 'error', error });
  }

  enqueueRelaxSuccess(): void {
    this.relaxQueue.push({ kind: 'null' });
  }
  enqueueRelaxError(error: unknown): void {
    this.relaxQueue.push({ kind: 'error', error });
  }

  enqueueSwitchRemixResult(value: string): void {
    this.switchRemixQueue.push({ kind: 'result', value });
  }
  enqueueSwitchRemixNull(): void {
    this.switchRemixQueue.push({ kind: 'null' });
  }
  enqueueSwitchRemixError(error: unknown): void {
    this.switchRemixQueue.push({ kind: 'error', error });
  }

  enqueueFaceSwapResult(value: MJDescribeLike): void {
    this.faceSwapQueue.push({ kind: 'result', value });
  }
  enqueueFaceSwapError(error: unknown): void {
    this.faceSwapQueue.push({ kind: 'error', error });
  }
  enqueueFaceSwapNull(): void {
    this.faceSwapQueue.push({ kind: 'null' });
  }

  async Imagine(prompt: string, loading?: ProgressHandler): Promise<MJResultLike | null> {
    this.calls.push({ method: 'Imagine', prompt });
    return popWithProgress(this.imagineQueue, `Imagine prompt "${prompt}"`, loading);
  }

  async Custom(args: CustomArgs): Promise<MJResultLike | null> {
    this.calls.push({ method: 'Custom', args });
    return popWithProgress(this.customQueue, `Custom customId "${args.customId}"`, args.loading);
  }

  async Describe(imgUri: string): Promise<MJDescribeLike | null> {
    this.calls.push({ method: 'Describe', imgUri });
    return pop(this.describeQueue, `Describe imgUri "${imgUri}"`);
  }

  async Shorten(prompt: string): Promise<MJShortenLike | null> {
    this.calls.push({ method: 'Shorten', prompt });
    return pop(this.shortenQueue, `Shorten prompt "${prompt}"`);
  }

  async Info(): Promise<MJInfoLike | null> {
    this.calls.push({ method: 'Info' });
    return pop(this.infoQueue, 'Info');
  }

  async Settings(): Promise<MJSettingsLike | null> {
    this.calls.push({ method: 'Settings' });
    return pop(this.settingsQueue, 'Settings');
  }

  async Reset(): Promise<void> {
    this.calls.push({ method: 'Reset' });
    const staged = this.resetQueue.shift();
    if (!staged) throw new Error('Mock has no staged Reset response');
    if (staged.kind === 'error') throw staged.error;
  }

  async Fast(): Promise<null> {
    this.calls.push({ method: 'Fast' });
    const staged = this.fastQueue.shift();
    if (!staged) throw new Error('Mock has no staged Fast response');
    if (staged.kind === 'error') throw staged.error;
    return null;
  }

  async Relax(): Promise<null> {
    this.calls.push({ method: 'Relax' });
    const staged = this.relaxQueue.shift();
    if (!staged) throw new Error('Mock has no staged Relax response');
    if (staged.kind === 'error') throw staged.error;
    return null;
  }

  async SwitchRemix(): Promise<string | null> {
    this.calls.push({ method: 'SwitchRemix' });
    return pop(this.switchRemixQueue, 'SwitchRemix');
  }

  async FaceSwap(target: string, source: string): Promise<MJDescribeLike | null> {
    this.calls.push({ method: 'FaceSwap', target, source });
    return pop(this.faceSwapQueue, `FaceSwap target "${target}" source "${source}"`);
  }

  lastCustomCall(): CustomArgs | undefined {
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const c = this.calls[i];
      if (c?.method === 'Custom') return c.args;
    }
    return undefined;
  }
}

function pop<T>(queue: StagedResponse<T>[], label: string): T | null {
  const staged = queue.shift();
  if (!staged) throw new Error(`Mock has no staged response for ${label}`);
  if (staged.kind === 'error') throw staged.error;
  if (staged.kind === 'null') return null;
  return staged.value;
}

async function popWithProgress(
  queue: (StagedImagine | StagedCustom)[],
  label: string,
  loading: ProgressHandler | undefined,
): Promise<MJResultLike | null> {
  const staged = queue.shift();
  if (!staged) throw new Error(`Mock has no staged response for ${label}`);
  if (loading && staged.progress) {
    for (const [uri, progress] of staged.progress) {
      loading(uri, progress);
      // Yield once between frames so any fire-and-forget editReply they
      // trigger has a chance to start its async work before the next call.
      await Promise.resolve();
    }
  }
  if (staged.kind === 'error') throw staged.error;
  if (staged.kind === 'null') return null;
  return staged.value;
}
