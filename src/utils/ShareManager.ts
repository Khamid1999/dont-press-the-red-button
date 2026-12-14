import { buildShareMessage, getChallengeUrl } from '../game/rules';

export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

export const ShareManager = {
  createPayload(secondsSurvived: number, won: boolean): SharePayload {
    const url =
      typeof window !== 'undefined' ? getChallengeUrl(window.location.href) : 'https://example.com/';
    const text = buildShareMessage(secondsSurvived, won, url);
    return {
      title: "DON'T PRESS THE RED BUTTON",
      text,
      url,
    };
  },

  canUseNativeShare(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  },

  async shareNative(secondsSurvived: number, won: boolean): Promise<'shared' | 'copied' | 'failed'> {
    const payload = this.createPayload(secondsSurvived, won);
    if (this.canUseNativeShare()) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
        });
        return 'shared';
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return 'failed';
        }
      }
    }
    const ok = await this.copyText(payload.text);
    return ok ? 'copied' : 'failed';
  },

  async copyText(value: string): Promise<boolean> {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // Fallback below
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(ta);
      return copied;
    } catch {
      return false;
    }
  },

  getTwitterShareUrl(secondsSurvived: number, won: boolean): string {
    const payload = this.createPayload(secondsSurvived, won);
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(payload.text)}`;
  },

  getWhatsAppShareUrl(secondsSurvived: number, won: boolean): string {
    const payload = this.createPayload(secondsSurvived, won);
    return `https://wa.me/?text=${encodeURIComponent(payload.text)}`;
  },
};
