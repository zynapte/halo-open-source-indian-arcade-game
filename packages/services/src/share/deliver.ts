export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** Share an image through the OS sheet, falling back to text share, then the clipboard. */
export async function deliverImage(
  blob: Blob,
  opts: { filename: string; title: string; text: string },
): Promise<ShareOutcome> {
  const file = new File([blob], opts.filename, { type: 'image/png' });
  const nav = typeof navigator === 'undefined' ? null : navigator;
  if (nav?.canShare?.({ files: [file] })) {
    await nav.share({ title: opts.title, text: opts.text, files: [file] });
    return 'shared';
  }
  if (nav?.share) {
    await nav.share({ title: opts.title, text: opts.text });
    return 'shared';
  }
  if (nav?.clipboard) {
    await nav.clipboard.writeText(opts.text);
    return 'copied';
  }
  return 'failed';
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to create blob from canvas'));
    }, 'image/png');
  });
}

/** Share plain text through the OS sheet, falling back to the clipboard. */
export async function deliverText(opts: { title: string; text: string }): Promise<ShareOutcome> {
  const nav = typeof navigator === 'undefined' ? null : navigator;
  if (nav?.share) {
    await nav.share({ title: opts.title, text: opts.text });
    return 'shared';
  }
  if (nav?.clipboard) {
    await nav.clipboard.writeText(opts.text);
    return 'copied';
  }
  return 'failed';
}
